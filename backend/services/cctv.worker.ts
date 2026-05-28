import { prisma } from '../db.js';

const ML_API_BASE = process.env.ML_API_URL || 'http://localhost:8001';

/**
 * Fetches a crowd snapshot from the Python ML API for a given office.
 * The ML API reads from snapshot JSON files written by the YOLO detection pipeline.
 */
async function fetchMlSnapshot(officeId, officeType = 'government') {
  try {
    const url = `${ML_API_BASE}/queue/snapshot?office_id=${officeId}&office_type=${officeType}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`ML API returned ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`⚠️  ML API unreachable for office ${officeId}: ${err.message}`);
    return null;
  }
}

/**
 * Initializes background loops for all registered office CCTV feeds.
 * Every 10 seconds it calls the Python ML API to get fresh crowd counts
 * and writes the result into the CctvAnalytics table.
 */
export async function startCctvMonitoringEngine() {
  console.log('📹 CCTV Monitoring Engine initialized — polling Python ML API every 10s.');

  setInterval(async () => {
    try {
      const activeCameras = await prisma.camera.findMany({ where: { status: 'ONLINE' } });

      for (const camera of activeCameras) {
        await analyzeCameraFeed(camera.id, camera.officeId, camera.serviceId);
      }
    } catch (error) {
      console.error('CCTV Core Processing Exception:', error.message);
    }
  }, 10000); // 10-second processing cadence
}

/**
 * Calls the ML API snapshot endpoint and stores the result in the DB.
 * Falls back to DB-derived count if the ML service is down.
 */
async function analyzeCameraFeed(cameraId, officeId, serviceId) {
  // 1. Try to get the live ML-detected headcount
  const mlData = await fetchMlSnapshot(officeId);

  let detectedHeadcount;
  let confidenceScore = null;

  if (mlData) {
    detectedHeadcount = mlData.people_in_queue ?? 0;
    // ML API doesn't return a numeric confidence here, but we note the source
    confidenceScore = mlData.wait_time_confidence === 'high' ? 0.9
      : mlData.wait_time_confidence === 'medium' ? 0.7
      : 0.5;
    console.log(
      `📊 [ML Snapshot] Office ${officeId}: ${detectedHeadcount} people detected ` +
      `(crowd: ${mlData.crowd_level}, wait: ${mlData.estimated_wait_minutes} min)`
    );
  } else {
    // Fallback: use active DB tickets + small variance as proxy
    const activeTokensInDb = await prisma.queueSnapshot.count({
      where: { officeId, serviceId, status: 'ACTIVE' }
    });
    const variance = Math.floor(Math.random() * 3) - 1;
    detectedHeadcount = Math.max(0, activeTokensInDb + variance);
    console.log(`⚠️  [Fallback] Office ${officeId}: using DB count ${detectedHeadcount}`);
  }

  // 2. Anomaly Flags: more physical bodies than active tickets
  const activeTokensInDb = await prisma.queueSnapshot.count({
    where: { officeId, serviceId, status: 'ACTIVE' }
  });
  const anomalyFlag = detectedHeadcount > activeTokensInDb + 2;

  // 3. Commit results to time-series analytics schema
  await prisma.cctvAnalytics.create({
    data: {
      cameraId,
      detectedHeadcount,
      anomalyFlag
    }
  });

  // 4. Also upsert a QueueSnapshot record so the queue router can serve live counts
  await prisma.queueSnapshot.create({
    data: {
      officeId,
      serviceId,
      peopleCount: detectedHeadcount,
      confidenceScore,
      source: mlData ? 'CV' : 'MANUAL',
      estimatedWaitMin: mlData?.estimated_wait_minutes ?? detectedHeadcount * 5,
      status: 'ACTIVE',
    }
  });

  if (anomalyFlag) {
    console.warn(
      `🚨 [Queue Anomaly] Office: ${officeId} | Camera spotted ${detectedHeadcount} ` +
      `citizens but DB only lists ${activeTokensInDb} active tickets.`
    );
  }

  // 5. Intelligent Emergency Workflows (Incidents & Alerts)
  const isCritical = (mlData && (mlData.crowd_level === 'heavy' || mlData.crowd_level === 'very_high')) || anomalyFlag;
  
  if (isCritical) {
    // Check if an active incident already exists for this office
    const existingIncident = await prisma.incident.findFirst({
      where: {
        officeId,
        status: { in: ['PENDING', 'ESCALATED'] }
      }
    });

    if (!existingIncident) {
      const incidentType = anomalyFlag ? 'ANOMALY' : 'OVERCROWDING';
      const severity = mlData?.crowd_level === 'very_high' ? 'CRITICAL' : 'WARNING';
      const desc = anomalyFlag 
        ? `Security anomaly: Detected ${detectedHeadcount} people but only ${activeTokensInDb} active tokens.`
        : `Crowd surge detected: ${detectedHeadcount} people in queue.`;

      const newIncident = await prisma.incident.create({
        data: {
          officeId,
          type: incidentType,
          severity,
          description: desc,
          confidenceScore,
          status: 'PENDING'
        },
        include: { office: true }
      });

      await prisma.alert.create({
        data: {
          incidentId: newIncident.id,
          title: `${incidentType} at ${newIncident.office.name}`,
          message: desc,
          priority: severity,
          active: true
        }
      });
      
      console.log(`🚨 [Emergency Generated] ${incidentType} at Office ${officeId}`);
    }
  } else if (mlData && (mlData.crowd_level === 'low' || mlData.crowd_level === 'moderate') && !anomalyFlag) {
    // Auto-resolve incidents if condition improves
    const activeIncidents = await prisma.incident.findMany({
      where: {
        officeId,
        status: { in: ['PENDING', 'ESCALATED'] }
      }
    });

    for (const incident of activeIncidents) {
      await prisma.incident.update({
        where: { id: incident.id },
        data: { status: 'RESOLVED', resolvedAt: new Date() }
      });
      // Deactivate associated alerts
      await prisma.alert.updateMany({
        where: { incidentId: incident.id },
        data: { active: false }
      });
      console.log(`✅ [Emergency Resolved] Incident ${incident.id} at Office ${officeId}`);
    }
  }
}