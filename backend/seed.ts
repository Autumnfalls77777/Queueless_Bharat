import 'dotenv/config';
import { prisma } from './db.ts';

const offices = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    name: "RTO Headquarters",
    type: "government",
    address: "Under Hill Rd, Civil Lines",
    latitude: 28.6653,
    longitude: 77.2255,
    state: "Delhi",
    district: "New Delhi",
    services: [
      { name: "Driving License", avgTime: 15 },
      { name: "Vehicle Registration", avgTime: 20 }
    ]
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    name: "Passport Seva Kendra",
    type: "government",
    address: "Herald House, ITO",
    latitude: 28.6288,
    longitude: 77.2405,
    state: "Delhi",
    district: "New Delhi",
    services: [
      { name: "Fresh Passport", avgTime: 25 },
      { name: "Passport Renewal", avgTime: 20 }
    ]
  }
];

async function main() {
  for (const o of offices) {
    const createdOffice = await prisma.office.create({
      data: {
        id: o.id,
        name: o.name,
        type: o.type,
        address: o.address,
        latitude: o.latitude,
        longitude: o.longitude,
        state: o.state,
        district: o.district,
      }
    });

    for (const s of o.services) {
      await prisma.service.create({
        data: {
          officeId: createdOffice.id,
          name: s.name,
          avgTime: s.avgTime
        }
      });
    }
  }
  console.log("Database seeded with offices.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
