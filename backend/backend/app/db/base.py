# import all the models so that Base has them before being imported by Alembic
from app.db.session import Base
from app.modules.auth.models import User, RefreshToken, RoleEnum
from app.modules.offices.models import Office, Service, StateHolidayCalendar
from app.modules.queue.models import QueueSnapshot, CrowdPrediction, Camera, CctvAnalytics, QueueSourceEnum, PredictionLevelEnum, CameraStatusEnum, EmergencyBroadcast, IncidentReport
from app.modules.tokens.models import VirtualToken, TokenStatusEnum
from app.modules.system.models import Announcement, Feedback, AuditLog
