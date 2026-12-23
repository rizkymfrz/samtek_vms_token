# Database schema (reference for the UI)

Two databases feed this app. Build pages against these field names; do not
invent columns.

| | Profile database | Analytics database |
|---|---|---|
| Owner | the VMS backend | each edge (`samtek_edge_new`) |
| Engine | MySQL, through Prisma | DuckDB (`<SAMTEK_STATS_DIR>/stats.duckdb`) |
| Holds | users, roles, edge servers, devices (cameras), layouts, floor plans, tickets | alarms, recognitions, counting statistics |
| Naming | Prisma camelCase fields, snake_case columns | snake_case |
| Keys | PK/FK/UNIQUE as in the schema below | **none**: no PK, FK or UNIQUE; relations only by `event_id` |

---

## 1. Profile database (Prisma, MySQL)

IDs are `BigInt` in Prisma. They are not JSON-serializable, so send them to the browser as strings.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/infrastructure/database/generated"
}

datasource db {
  provider = "mysql"
}

model User {
  id                 BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  username           String    @db.VarChar(100)
  email              String    @db.VarChar(255)
  password           String    @db.VarChar(255)
  avatar             String?   @db.Text
  platformRoleId     BigInt?   @map("platform_role_id") @db.UnsignedBigInt
  emailVerifiedAt    DateTime? @map("email_verified_at") @db.Timestamp(0)
  isActive           Boolean   @default(true) @map("is_active")
  createdAt          DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt          DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt          DateTime? @map("deleted_at") @db.Timestamp(0)

  platformRole  Role?            @relation(fields: [platformRoleId], references: [id], onDelete: Restrict, map: "fk_users_platform_role_id")
  serverRoles   UserServerRole[]
  layouts       Layout[]
  activities    UserActivity[]
  refreshTokens RefreshToken[]
  tickets       Ticket[]
  ticketEvents  TicketEvent[]
  ticketEvidences     TicketEvidence[]
  ticketLinks         TicketLink[]
  ticketLinkDeliveries TicketLinkDelivery[]

  @@unique([username], map: "uq_users_username")
  @@unique([email], map: "uq_users_email")
  @@map("users")
}

model EdgeServerGroup {
  id          BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  parentId    BigInt?   @map("parent_id") @db.UnsignedBigInt
  name        String    @db.VarChar(100)
  code        String    @db.VarChar(100)
  description String?   @db.Text
  latitude  Decimal?  @db.Decimal(10, 7)
  longitude Decimal?  @db.Decimal(10, 7)
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt   DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt   DateTime? @map("deleted_at") @db.Timestamp(0)

  parent      EdgeServerGroup?  @relation("EdgeServerGroupHierarchy", fields: [parentId], references: [id], onDelete: Restrict, map: "fk_edge_server_groups_parent_id")
  children    EdgeServerGroup[] @relation("EdgeServerGroupHierarchy")
  edgeServers EdgeServer[]
  floorplans  Floorplan[]

  @@unique([code], map: "uq_edge_server_groups_code")
  @@map("edge_server_groups")
}

model EdgeServer {
  id                 BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  groupId            BigInt?   @map("group_id") @db.UnsignedBigInt
  name               String    @db.VarChar(100)
  description        String?   @db.Text
  webrtcUrl          String?   @map("webrtc_url") @db.VarChar(2048)
  hostAddress        String?   @map("host_address") @db.VarChar(255)
  localHostAddress   String?   @map("local_host_address") @db.VarChar(255)
  webrtcUrlLocal     String?   @map("webrtc_url_local") @db.VarChar(2048)
  macAddress         String?   @map("mac_address") @db.VarChar(32)
  credentialKey      String?   @map("credential_key") @db.VarChar(255)
  isActive           Boolean   @default(true) @map("is_active")
  lastSeenAt         DateTime? @map("last_seen_at") @db.Timestamp(0)
  latitude           Decimal?  @db.Decimal(10, 7)
  longitude          Decimal?  @db.Decimal(10, 7)
  createdAt          DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt          DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt          DateTime? @map("deleted_at") @db.Timestamp(0)

  group           EdgeServerGroup? @relation(fields: [groupId], references: [id], onDelete: Restrict, map: "fk_edge_servers_group_id")
  userServerRoles UserServerRole[]
  devices         Device[]
  tickets         Ticket[]
  ticketAlerts    TicketAlert[]
  ticketRules     TicketRule[]

  @@map("edge_servers")
}

model Role {
  id          BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  name        String    @db.VarChar(100)
  description String?   @db.Text
  isSystem    Boolean   @default(false) @map("is_system")
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt   DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt   DateTime? @map("deleted_at") @db.Timestamp(0)

  platformUsers   User[]
  permissions     RolePermission[]
  userServerRoles UserServerRole[]

  @@unique([name], map: "uq_roles_name")
  @@map("roles")
}

model Permission {
  id          BigInt  @id @default(autoincrement()) @db.UnsignedBigInt
  code        String  @db.VarChar(150)
  description String? @db.Text

  roles RolePermission[]

  @@unique([code], map: "uq_permissions_code")
  @@map("permissions")
}

model RolePermission {
  roleId       BigInt @map("role_id") @db.UnsignedBigInt
  permissionId BigInt @map("permission_id") @db.UnsignedBigInt

  role       Role       @relation(fields: [roleId], references: [id], onDelete: Cascade, map: "fk_role_permissions_role_id")
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade, map: "fk_role_permissions_permission_id")

  @@id([roleId, permissionId])
  @@map("role_permissions")
}

model UserServerRole {
  id           BigInt   @id @default(autoincrement()) @db.UnsignedBigInt
  userId       BigInt   @map("user_id") @db.UnsignedBigInt
  edgeServerId BigInt   @map("edge_server_id") @db.UnsignedBigInt
  roleId       BigInt   @map("role_id") @db.UnsignedBigInt
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamp(0)

  user       User       @relation(fields: [userId], references: [id], onDelete: Restrict, map: "fk_user_server_roles_user_id")
  edgeServer EdgeServer @relation(fields: [edgeServerId], references: [id], onDelete: Restrict, map: "fk_user_server_roles_edge_server_id")
  role       Role       @relation(fields: [roleId], references: [id], onDelete: Restrict, map: "fk_user_server_roles_role_id")

  @@unique([userId, edgeServerId], map: "uq_user_server_roles_user_id_edge_server_id")
  @@map("user_server_roles")
}

model Device {
  id                 BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  edgeServerId       BigInt    @map("edge_server_id") @db.UnsignedBigInt
  name               String    @db.VarChar(100)
  isEnabled          Boolean   @default(true) @map("is_enabled")
  sourceMain         String    @map("source_main") @db.Text
  sourceSub          String?   @map("source_sub") @db.Text
  sourceThird        String?   @map("source_third") @db.Text
  analyticId         String?   @map("analytic_id") @db.VarChar(64)
  analyticParams     Json?     @map("analytic_params")
  perimeters         Json?
  actionRule         Json?     @map("action_rule")
  isRecordingEnabled Boolean   @default(false) @map("is_recording_enabled")
  applyStatus        String?   @map("apply_status") @db.VarChar(16)
  applyErrorCode     String?   @map("apply_error_code") @db.VarChar(64)
  applyErrorField    String?   @map("apply_error_field") @db.VarChar(128)
  applyErrorMessage  String?   @map("apply_error_message") @db.VarChar(512)
  applyReportedAt    DateTime? @map("apply_reported_at") @db.Timestamp(0)
  latitude           Decimal?  @db.Decimal(10, 7)
  longitude          Decimal?  @db.Decimal(10, 7)
  createdAt          DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt          DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt          DateTime? @map("deleted_at") @db.Timestamp(0)

  edgeServer    EdgeServer     @relation(fields: [edgeServerId], references: [id], onDelete: Restrict, map: "fk_devices_edge_server_id")
  layoutDevices    LayoutDevice[]
  floorplanDevices FloorplanDevice[]
  tickets          Ticket[]

  @@map("devices")
}

model Action {
  id                BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  edgeServerId      BigInt    @map("edge_server_id") @db.UnsignedBigInt
  name              String    @db.VarChar(100)
  isEnabled         Boolean   @default(true) @map("is_enabled")
  protocol          String    @db.VarChar(16)
  config            Json
  headers           Json?
  applyStatus       String?   @map("apply_status") @db.VarChar(16)
  applyErrorCode    String?   @map("apply_error_code") @db.VarChar(64)
  applyErrorField   String?   @map("apply_error_field") @db.VarChar(128)
  applyErrorMessage String?   @map("apply_error_message") @db.VarChar(512)
  applyReportedAt   DateTime? @map("apply_reported_at") @db.Timestamp(0)
  createdAt         DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt         DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt         DateTime? @map("deleted_at") @db.Timestamp(0)

  edgeServer EdgeServer @relation(fields: [edgeServerId], references: [id], onDelete: Restrict, map: "fk_actions_edge_server_id")

  @@index([edgeServerId, deletedAt], map: "idx_actions_edge_server_id_deleted_at")
  @@map("actions")
}

model Layout {
  id          BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  userId      BigInt    @map("user_id") @db.UnsignedBigInt
  name        String    @db.VarChar(100)
  description String?   @db.Text
  isDefault   Boolean   @default(false) @map("is_default")
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt   DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt   DateTime? @map("deleted_at") @db.Timestamp(0)

  user    User           @relation(fields: [userId], references: [id], onDelete: Restrict, map: "fk_layouts_user_id")
  devices LayoutDevice[]

  @@map("layouts")
}

model LayoutDevice {
  id             BigInt   @id @default(autoincrement()) @db.UnsignedBigInt
  layoutId       BigInt   @map("layout_id") @db.UnsignedBigInt
  deviceRecordId BigInt   @map("device_record_id") @db.UnsignedBigInt
  position       Int      @db.UnsignedSmallInt
  createdAt      DateTime @default(now()) @map("created_at") @db.Timestamp(0)

  layout Layout @relation(fields: [layoutId], references: [id], onDelete: Cascade, map: "fk_layout_devices_layout_id")
  device Device @relation(fields: [deviceRecordId], references: [id], onDelete: Restrict, map: "fk_layout_devices_device_record_id")

  @@unique([layoutId, position], map: "uq_layout_devices_layout_id_position")
  @@unique([layoutId, deviceRecordId], map: "uq_layout_devices_layout_id_device_record_id")
  @@map("layout_devices")
}

model Floorplan {
  id        BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  groupId   BigInt    @map("group_id") @db.UnsignedBigInt
  parentId  BigInt?   @map("parent_id") @db.UnsignedBigInt
  name      String    @db.VarChar(100)
  imageKey  String?   @map("image_key") @db.VarChar(255)
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt DateTime? @map("deleted_at") @db.Timestamp(0)

  group    EdgeServerGroup   @relation(fields: [groupId], references: [id], onDelete: Restrict, map: "fk_floorplans_group_id")
  parent   Floorplan?        @relation("FloorplanHierarchy", fields: [parentId], references: [id], onDelete: Restrict, map: "fk_floorplans_parent_id")
  children Floorplan[]       @relation("FloorplanHierarchy")
  devices  FloorplanDevice[]

  @@index([groupId], map: "idx_floorplans_group_id")
  @@index([parentId], map: "idx_floorplans_parent_id")
  @@map("floorplans")
}

model FloorplanDevice {
  id             BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  floorplanId    BigInt    @map("floorplan_id") @db.UnsignedBigInt
  deviceRecordId BigInt    @map("device_record_id") @db.UnsignedBigInt
  xPosition      Decimal   @map("x_position") @db.Decimal(7, 6)
  yPosition      Decimal   @map("y_position") @db.Decimal(7, 6)
  rotationDegrees    Int       @default(0) @map("rotation_degrees") @db.UnsignedSmallInt
  fieldOfViewDegrees Int       @default(90) @map("field_of_view_degrees") @db.UnsignedSmallInt
  createdAt      DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt      DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)

  floorplan Floorplan @relation(fields: [floorplanId], references: [id], onDelete: Cascade, map: "fk_floorplan_devices_floorplan_id")
  device    Device    @relation(fields: [deviceRecordId], references: [id], onDelete: Restrict, map: "fk_floorplan_devices_device_record_id")

  @@unique([floorplanId, deviceRecordId], map: "uq_floorplan_devices_floorplan_id_device_record_id")
  @@index([deviceRecordId], map: "idx_floorplan_devices_device_record_id")
  @@map("floorplan_devices")
}

model UserActivity {
  id        BigInt   @id @default(autoincrement()) @db.UnsignedBigInt
  userId    BigInt   @map("user_id") @db.UnsignedBigInt
  action    String   @db.VarChar(255)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamp(0)

  user User @relation(fields: [userId], references: [id], onDelete: Restrict, map: "fk_user_activities_user_id")

  @@map("user_activities")
}

model RefreshToken {
  id        BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  userId    BigInt    @map("user_id") @db.UnsignedBigInt
  tokenHash String    @map("token_hash") @db.Char(64)
  expiresAt DateTime  @map("expires_at") @db.Timestamp(0)
  revokedAt DateTime? @map("revoked_at") @db.Timestamp(0)
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamp(0)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade, map: "fk_refresh_tokens_user_id")

  @@unique([tokenHash], map: "uq_refresh_tokens_token_hash")
  @@map("refresh_tokens")
}

model Ticket {
  id                 BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  edgeServerId       BigInt    @map("edge_server_id") @db.UnsignedBigInt
  deviceRecordId     BigInt    @map("device_record_id") @db.UnsignedBigInt
  analyticId         String    @map("analytic_id") @db.VarChar(64)
  kind               String    @db.VarChar(64)
  perimeterName      String?   @map("perimeter_name") @db.VarChar(100)
  title              String    @db.VarChar(255)
  description        String?   @db.Text
  riskLevel          String    @map("risk_level") @db.VarChar(16)
  status             String    @db.VarChar(24)
  assigneeId         BigInt?   @map("assignee_id") @db.UnsignedBigInt
  assignedAt         DateTime? @map("assigned_at") @db.Timestamp(0)
  ackDeadlineAt      DateTime? @map("ack_deadline_at") @db.Timestamp(0)
  acknowledgedAt     DateTime? @map("acknowledged_at") @db.Timestamp(0)
  escalatedAt        DateTime? @map("escalated_at") @db.Timestamp(0)
  reassignCount      Int       @default(0) @map("reassign_count") @db.UnsignedSmallInt
  alertCount         Int       @default(1) @map("alert_count") @db.UnsignedInt
  firstAlertAt       DateTime  @map("first_alert_at") @db.Timestamp(0)
  lastAlertAt        DateTime  @map("last_alert_at") @db.Timestamp(0)
  snapshotKey        String?   @map("snapshot_key") @db.VarChar(255)
  resolutionType     String?   @map("resolution_type") @db.VarChar(16)
  resolutionNote     String?   @map("resolution_note") @db.Text
  resolveRequestedAt DateTime? @map("resolve_requested_at") @db.Timestamp(0)
  closedAt           DateTime? @map("closed_at") @db.Timestamp(0)
  createdAt          DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt          DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)

  edgeServer EdgeServer    @relation(fields: [edgeServerId], references: [id], onDelete: Restrict, map: "fk_tickets_edge_server_id")
  device     Device        @relation(fields: [deviceRecordId], references: [id], onDelete: Restrict, map: "fk_tickets_device_record_id")
  assignee   User?         @relation(fields: [assigneeId], references: [id], onDelete: Restrict, map: "fk_tickets_assignee_id")
  alerts     TicketAlert[]
  events     TicketEvent[]
  evidences  TicketEvidence[]
  links      TicketLink[]
  linkDeliveries TicketLinkDelivery[]

  @@index([deviceRecordId, analyticId, kind, status], map: "idx_tickets_merge_lookup")
  @@index([edgeServerId, status, lastAlertAt], map: "idx_tickets_edge_server_id_status")
  @@index([assigneeId, status], map: "idx_tickets_assignee_id_status")
  @@index([assigneeId, assignedAt], map: "idx_tickets_assignee_id_assigned_at")
  @@index([status, ackDeadlineAt], map: "idx_tickets_status_ack_deadline_at")
  @@map("tickets")
}

model TicketAlert {
  id               BigInt   @id @default(autoincrement()) @db.UnsignedBigInt
  ticketId         BigInt   @map("ticket_id") @db.UnsignedBigInt
  edgeServerId     BigInt   @map("edge_server_id") @db.UnsignedBigInt
  eventId          String   @map("event_id") @db.Char(26)
  occurredAt       DateTime @map("occurred_at") @db.Timestamp(3)
  analyticId       String   @map("analytic_id") @db.VarChar(64)
  kind             String   @db.VarChar(64)
  title            String   @db.VarChar(255)
  description      String?  @db.Text
  riskLevel        String   @map("risk_level") @db.VarChar(16)
  perimeterName    String?  @map("perimeter_name") @db.VarChar(100)
  objectLabel      String   @map("object_label") @db.VarChar(100)
  objectConfidence Float    @map("object_confidence")
  detail           Json?
  imageKey         String?  @map("image_key") @db.VarChar(255)
  createdAt        DateTime @default(now()) @map("created_at") @db.Timestamp(0)

  ticket     Ticket     @relation(fields: [ticketId], references: [id], onDelete: Restrict, map: "fk_ticket_alerts_ticket_id")
  edgeServer EdgeServer @relation(fields: [edgeServerId], references: [id], onDelete: Restrict, map: "fk_ticket_alerts_edge_server_id")

  @@unique([edgeServerId, eventId], map: "uq_ticket_alerts_edge_server_id_event_id")
  @@index([ticketId, occurredAt], map: "idx_ticket_alerts_ticket_id_occurred_at")
  @@map("ticket_alerts")
}

model TicketEvent {
  id          BigInt   @id @default(autoincrement()) @db.UnsignedBigInt
  ticketId    BigInt   @map("ticket_id") @db.UnsignedBigInt
  actorUserId BigInt?  @map("actor_user_id") @db.UnsignedBigInt
  type        String   @db.VarChar(32)
  data        Json?
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamp(3)

  ticket Ticket @relation(fields: [ticketId], references: [id], onDelete: Restrict, map: "fk_ticket_events_ticket_id")
  actor  User?  @relation(fields: [actorUserId], references: [id], onDelete: Restrict, map: "fk_ticket_events_actor_user_id")

  @@index([ticketId, id], map: "idx_ticket_events_ticket_id")
  @@map("ticket_events")
}

model TicketRule {
  id           BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  edgeServerId BigInt    @map("edge_server_id") @db.UnsignedBigInt
  analyticId   String    @map("analytic_id") @db.VarChar(64)
  kind         String    @db.VarChar(64)
  isEnabled    Boolean   @default(false) @map("is_enabled")
  isReviewed   Boolean   @default(false) @map("is_reviewed")
  firstSeenAt  DateTime  @map("first_seen_at") @db.Timestamp(0)
  lastSeenAt   DateTime  @map("last_seen_at") @db.Timestamp(0)
  createdAt    DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt    DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)

  edgeServer EdgeServer @relation(fields: [edgeServerId], references: [id], onDelete: Restrict, map: "fk_ticket_rules_edge_server_id")

  @@unique([edgeServerId, analyticId, kind], map: "uq_ticket_rules_edge_server_id_analytic_id_kind")
  @@index([edgeServerId, isReviewed, lastSeenAt], map: "idx_ticket_rules_edge_server_id_is_reviewed")
  @@map("ticket_rules")
}

model TicketEvidence {
  id           BigInt   @id @default(autoincrement()) @db.UnsignedBigInt
  ticketId     BigInt   @map("ticket_id") @db.UnsignedBigInt
  uploadedById BigInt   @map("uploaded_by_id") @db.UnsignedBigInt
  imageKey     String   @map("image_key") @db.VarChar(255)
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamp(0)

  ticket     Ticket @relation(fields: [ticketId], references: [id], onDelete: Restrict, map: "fk_ticket_evidences_ticket_id")
  uploadedBy User   @relation(fields: [uploadedById], references: [id], onDelete: Restrict, map: "fk_ticket_evidences_uploaded_by_id")

  @@index([ticketId, id], map: "idx_ticket_evidences_ticket_id")
  @@map("ticket_evidences")
}

model TicketLink {
  id        BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  ticketId  BigInt    @map("ticket_id") @db.UnsignedBigInt
  userId    BigInt    @map("user_id") @db.UnsignedBigInt
  tokenHash String    @map("token_hash") @db.Char(64)
  revokedAt DateTime? @map("revoked_at") @db.Timestamp(0)
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamp(0)

  ticket Ticket @relation(fields: [ticketId], references: [id], onDelete: Restrict, map: "fk_ticket_links_ticket_id")
  user   User   @relation(fields: [userId], references: [id], onDelete: Restrict, map: "fk_ticket_links_user_id")

  @@unique([tokenHash], map: "uq_ticket_links_token_hash")
  @@index([ticketId, userId], map: "idx_ticket_links_ticket_id_user_id")
  @@map("ticket_links")
}

model TicketLinkDelivery {
  id            BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  ticketId      BigInt    @map("ticket_id") @db.UnsignedBigInt
  userId        BigInt    @map("user_id") @db.UnsignedBigInt
  reason        String    @db.VarChar(16)
  status        String    @db.VarChar(16)
  attempts      Int       @default(0) @db.UnsignedSmallInt
  nextAttemptAt DateTime  @map("next_attempt_at") @db.Timestamp(0)
  lastError     String?   @map("last_error") @db.VarChar(255)
  sentAt        DateTime? @map("sent_at") @db.Timestamp(0)
  createdAt     DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt     DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)

  ticket Ticket @relation(fields: [ticketId], references: [id], onDelete: Restrict, map: "fk_ticket_link_deliveries_ticket_id")
  user   User   @relation(fields: [userId], references: [id], onDelete: Restrict, map: "fk_ticket_link_deliveries_user_id")

  @@index([status, nextAttemptAt], map: "idx_ticket_link_deliveries_status_next_attempt_at")
  @@index([ticketId, createdAt], map: "idx_ticket_link_deliveries_ticket_id_created_at")
  @@map("ticket_link_deliveries")
}
```

### Things to remember when building on it

- **A camera is a `Device`.** It belongs to one `EdgeServer`. Its identity is `Device.id`. The edge-side `device_id` (stream
  names `dev{id}_main|sub`, MQTT messages, the analytics tables) is `String(Device.id)`. Central assigns it; nobody types it.
- **An edge server is identified by `EdgeServer.id`**, also in MQTT: `samtek/v1/{id}/down` and `samtek/v1/{id}/up`. Topics are
  computed, not stored. The UI shows the id on the server detail so it can be copied into the edge config.
- **Analytics history**: rows written before the id switch keep the old edge `device_id` (e.g. `cam-001`) and no longer match any
  device. Central pushes `device.apply` to the edge; the result of the last apply is stored on the device (`apply*` columns).
- **One analytic per camera**: `Device.analyticId` is a single value (nullable = no analytic). `analyticParams` and
  `perimeters` are JSON blobs validated by the edge (see section 3).
- **Streams per camera:** `sourceMain` (required), `sourceSub` and `sourceThird` (optional). Prefer the sub stream for grids
  and the main stream for a single large view. The frontend only uses main and sub.
- **Live video** is delivered per edge server through `EdgeServer.webrtcUrl` (public) or `webrtcUrlLocal` (LAN), the address of the edge relay's HTTP port (`http://<host>:<relay HTTP port>`, 7500 in a deployment). The player POSTs its SDP offer to `<webrtcUrl>/<app>/<stream>/whep` (WHEP) and expects `201` with the answer. Before it builds the peer connection it sends an `OPTIONS` to the same address and uses the `Link: rel="ice-server"` headers of the answer as `iceServers` (the edge puts its STUN and TURN servers there when `SAMTEK_RELAY_ONLINE` is on); no answer or an error means no ICE servers and the player goes on. A page served over `https:` cannot call a `http:` relay (`pickRelayUrl` then gives no address), so behind TLS the relay address must be `https:` too.
- **Online state:** `EdgeServer.isActive` is the switch, `EdgeServer.lastSeenAt` is the heartbeat. A camera is only
  watchable when `Device.isEnabled`, its server `isActive`, and `lastSeenAt` is recent.
- **Actions** are targets an edge server forwards alarms to (`Action.protocol`: `http`, `websocket`, `modbus_tcp`). The API
  returns `protocol`, `settings` (the fields of that protocol, defaults filled in), `headerNames`, `applyStatus` and
  `applyError`. `Action.headers` is write-only and never reaches the browser. `Device.actionRule` (`isEnabled`, `actionIds`,
  `trigger`, `schedule`) points at actions of the same server; the edge reports `actions` in `edge.state` when it supports them.
- **Soft delete:** most tables have `deletedAt`. Hide rows where it is not null.
- **Layouts are per user.** A layout is an ordered list of cameras: `LayoutDevice.position` (from 1, unique per layout, at most
  100) is the order, and a camera can appear once per layout. The API has no `rows`/`columns`. `isDefault` marks the layout
  opened first. The grid the user watches (1×1, 2×2 or 3×3) and the page split are local preferences in IndexedDB
  (`live:grid`), not in the API.
- **Geographic position** is stored directly on `EdgeServerGroup`, `EdgeServer` and `Device` as `latitude` / `longitude`
  (nullable, one current position, no history). Either both are set or both are `null` (a database CHECK enforces it);
  latitude is -90..90, longitude -180..180, at most 7 decimals. Prisma returns them as `Decimal`; the API sends plain numbers.
- **Floor plans** (section below) are an image of a building or floor owned by one `EdgeServerGroup`. A camera is placed on a
  plan by relative `x` / `y`, never by pixels.
- **Never send** `User.password`, `RefreshToken.tokenHash` or `EdgeServer.credentialKey` to the browser.

---

### Floor plans

A floor plan is the image of a building or a floor, with cameras placed on it. It is not a geographic map: geographic
positions are the `latitude` / `longitude` columns above. The models are in the schema (`Floorplan`, `FloorplanDevice`).

- **Owner and hierarchy.** Every plan belongs to one `EdgeServerGroup` (`groupId`, required, cannot change). `parentId` nests plans
  inside the same group, up to 10 levels: `Main Building` (no image needed) -> `Floor 1`, `Floor 2`. A parent must be in the same group.
- **Image.** Uploaded through the API (PNG, JPEG or WebP, up to 10 MB), stored on the backend disk. The database holds only
  `imageKey` (an internal file key), which is never sent to the browser. The API sends `hasImage` and serves the file at
  `GET /v1/floorplans/{id}/image`, which needs the `Authorization` header, so fetch it with the token and show it from a blob URL
  instead of putting the URL in an `<img src>`. A plan without an image is valid (`hasImage: false`).
- **Placement.** `FloorplanDevice` links a `Device` to a plan with `xPosition` / `yPosition`, each 0..1 (share of the image width and
  height; 0 is left / top). The API calls them `x` and `y`.
  `rotationDegrees` (0..359, 0 = up, 90 = right, default 0) and `fieldOfViewDegrees` (1..360, default 90) are whole degrees;
  the API calls them `rotation` and `fieldOfView`, both optional on write. A camera appears at most once per plan but may be on several plans.
  The cameras must belong to an edge server in the plan's group or its subgroups. The list is replaced as a whole
  (`PUT /v1/floorplans/{id}/devices`).
- **Access.** Plans use platform permissions `floorplans.read|create|update|delete`, like groups; a role on one server does not
  grant them. Cameras the user cannot read come back as `"device": null`.
- **Deleting** a plan soft-deletes it with all child plans and their placements. Deleting a device removes its placements.

**UI types** (`features/floorplan/types.ts`) now follow the backend: `Floorplan` has `groupId`, `parentId`, `name`, `hasImage`
and a computed `label` (parent names joined by ` · `); size is read from the loaded image. A placement is keyed by
`floorplanId:deviceRecordId` on the client and uses `rotation` / `fieldOfView`. A camera may be on several plans.
The image is shown through `/api/floorplans/{id}/image`, which adds the token server-side.

### Tickets

An edge `event.alarm` becomes a ticket for an officer to work. The models are in the schema (`Ticket`, `TicketAlert`,
`TicketEvent`, `TicketRule`). The edge's own `alarm_events` (section 2) is a separate store: the Alerts page reads it
straight from the edge, tickets live in the central database.

- **No create endpoint.** Tickets are created by the API from alarms; the UI only lists and works them. One ticket holds many
  alarms (`alertCount`), each kept in `TicketAlert` and deduplicated by `(edgeServerId, eventId)`.
- **Which events count (`TicketRule`).** One rule per `(edgeServerId, analyticId, kind)`. A kind seen for the first time is
  registered with `isEnabled: false` and `isReviewed: false` and its alarm is skipped; someone must switch it on. Rules cannot be
  created or deleted through the API. The UI shows undecided kinds first.
- **Merge.** Alarms with the same device, `analyticId`, `kind` and `perimeterName` join the same unfinished ticket while the
  last alarm is at most 5 minutes older (sliding window). `riskLevel` is the highest of its alarms.
- **Status** (`Ticket.status`): `open` -> `acknowledged` -> `in_progress` -> `resolve_requested` -> `resolved` or `false_alarm`.
  `reject` sends `resolve_requested` back to `in_progress`; `request-resolution` is also allowed from `acknowledged`. An action
  from the wrong status is `409 TICKET_STATE_CONFLICT`. `resolutionType` is `resolved` | `false_alarm` and is the status the
  ticket gets when approved; `resolutionNote` is required when requesting and rejecting. Requesting also needs at least one evidence photo (`422 EVIDENCE_REQUIRED`).
- **Assignment.** The API picks the officer with the fewest active tickets on that server (`open`, `acknowledged`,
  `in_progress`). An `open` ticket has `ackDeadlineAt` (5 minutes). Past it, the ticket moves to the next officer
  (`reassignCount` +1). After every officer was tried, `escalatedAt` is set and a supervisor must step in. With no officer,
  `assigneeId` is `null`.
- **Permissions** (per server): `tickets.read`, `tickets.handle` (assignee only), `tickets.approve` (supervisor) and
  `tickets.manage-rules`. `GET /v1/auth/me` does not return permissions, so the UI shows officer actions only to the assignee
  and lets the API answer `403` for the rest.
- **Timeline.** `TicketEvent.type`: `created`, `merged`, `assigned`, `reassigned`, `escalated`, `acknowledged`, `started`,
  `resolution_requested`, `approved`, `rejected`. `actorUserId` null means the system acted.
- **Evidence photos** (`TicketEvidence`). The assignee attaches 1 to 10 photos (PNG, JPEG or WebP, up to 10 MB each) while the ticket is
  `acknowledged` or `in_progress`. They are shown through `/api/tickets/{id}/evidence/{evidenceId}`.
- **Image.** `snapshotKey`, `TicketAlert.imageKey` and `TicketEvidence.imageKey` are internal file keys, never sent to the browser. The API sends
  `hasImage` and serves the first alarm's JPEG at `GET /v1/tickets/{id}/image` (needs the token), shown through
  `/api/tickets/{id}/image`.
- **Link without login** (`TicketLink`, `TicketLinkDelivery`). When a ticket is assigned or reassigned, the API sends the officer a
  WhatsApp link `https://<vms>/t#<token>`. The page `/t` is public: it reads the token from the URL fragment, removes it from the
  address bar, and sends it as the `X-Ticket-Link` header through `/api/ticket-link/ticket/*`. Only the SHA-256 of the token is
  stored. The link works while the ticket is open and the officer is still its assignee; reassigning or closing kills it. It can
  view the ticket, add photos, acknowledge, start and request resolution; approve and reject need a login. A dead link answers
  `401 TICKET_LINK_INVALID`, which the BFF turns into `410` so the browser does not redirect to the login page.
  `POST /api/tickets/{id}/link-deliveries` sends a fresh link (at most once a minute per ticket).
- **Realtime.** The API publishes `ticket.updated` to `samtek/v1/tickets/{edgeServerId}` (ids and state only). The UI refetches
  on it; without MQTT it polls every 30 seconds.
- **Times** are UTC in the API; the UI shows Asia/Jakarta.

**UI types** are in `features/tickets/types.ts`, parsed from `features/tickets/schemas/ticket.ts`. BFF routes:
`/api/tickets` (with `/{id}`, `/{id}/{action}`, `/{id}/image`, `/{id}/evidence`, `/{id}/link-deliveries`),
`/api/edge-servers/{serverId}/ticket-rules` and the public `/api/ticket-link/ticket/*`.

### Contacts

A user has no phone number. The numbers and addresses the system writes to
live in contacts, and the WhatsApp number of a user is a channel of the contact
of that user. Notifications (`/v1/contacts`) and the ticket link of an officer
both read it from there.

```prisma
model Contact {
  id        BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  userId    BigInt?   @map("user_id") @db.UnsignedBigInt // at most one contact per user
  name      String    @db.VarChar(100)
  isActive  Boolean   @default(true) @map("is_active")
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)
  deletedAt DateTime? @map("deleted_at") @db.Timestamp(0)

  @@unique([userId], map: "uq_contacts_user_id")
  @@map("contacts")
}

model ContactChannel {
  id         BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  contactId  BigInt    @map("contact_id") @db.UnsignedBigInt
  channel    String    @db.VarChar(16) // whatsapp | telegram | email
  address    String    @db.VarChar(255) // normalized; unique with channel
  isActive   Boolean   @default(true) @map("is_active")
  verifiedAt DateTime? @map("verified_at") @db.Timestamp(0)
  createdAt  DateTime  @default(now()) @map("created_at") @db.Timestamp(0)
  updatedAt  DateTime? @updatedAt @map("updated_at") @db.Timestamp(0)

  @@unique([channel, address], map: "uq_contact_channels_channel_address")
  @@map("contact_channels")
}
```

The page `/notifications` (`features/contacts`) edits contacts and their
channels through `/api/contacts` and `/api/contacts/{id}/channels`. The Users
table shows the first active WhatsApp channel of the contact of each user (or
`No number`), and hides the column when the signed-in user cannot read contacts.

### Notification routes and alarm notifications

A route chooses which alarms go to which contact channels. The API stores them
in `notification_routes` and `notification_route_targets`; the alarms that were
sent, with one delivery per channel, in `alarm_notifications` and
`notification_deliveries`. They live in the central database and are read only
through the API (`features/notification-routes`, `features/alarm-notifications`).

- **Scope** is fixed at creation: `device`, `server`, `group` (with its
  subgroups) or `global`. `server` and `device` routes live under
  `/v1/edge-servers/{serverId}/notification-routes` (permission per server);
  `group` and `global` routes live under `/v1/notification-routes` (platform
  permission). The BFF mirrors both families under `/api/edge-servers/{serverId}/notification-routes`
  and `/api/notification-routes`, each with `/{id}` and `/{id}/targets` (`PUT`).
- **Filters** are optional and empty means all: `analyticId`, `kind` and
  `minRiskLevel` (`low`, `medium`, `high`, and anything higher).
  `cooldownSeconds` is 0 to 86400. `PATCH` with `null` clears a filter.
- **Recipients** are contact channels (not contacts), at most 50 per route,
  replaced as a whole.
- **History** (`GET /v1/edge-servers/{serverId}/alarm-notifications`, through
  `/api/edge-servers/{serverId}/alarm-notifications`) keeps 7 days. A delivery is
  `pending`, `sent` (accepted by the dispatcher, not necessarily received),
  `skipped`, `failed` or `expired`.

### Email templates

The alarm email is rendered by the API from a stored template, or from a default
in the API code when none matches. The VMS only edits templates and shows a
preview (`features/email-templates`, through `/api/email-templates`, which
mirrors `/v1/email-templates` with `/{id}` and `/preview`). Permissions are
`email-templates.read` (list, get, preview) and `email-templates.manage`
(create, update, delete).

| Field | Type |
|---|---|
| `id` | BIGINT, a string in the API |
| `analyticId` | slug `^[a-z0-9][a-z0-9_.-]{0,63}$` |
| `kind` | slug or `null`: `null` applies to every kind of the analytic |
| `subjectTemplate` | string, at most 255 characters |
| `bodyHtml` | string, at most 60,000 characters |
| `isActive` | boolean |
| `createdAt`, `updatedAt` | ISO date, `updatedAt` may be `null` |

- `GET /v1/email-templates/default` (`email-templates.read`) gives the
  `subjectTemplate` and `bodyHtml` an alarm gets without a template; the
  `Start from default` button fills a new template with it, through
  `/api/email-templates/default`.
- One template at most per (`analyticId`, `kind`). `analyticId` and `kind` are
  fixed after creation (`PATCH` takes `subjectTemplate`, `bodyHtml`, `isActive`
  and rejects `null`).
- An alarm uses the active template with the same analytic and kind, then the
  active one of the analytic without a kind, then the default. Deleting or
  deactivating a template falls back, it is not an error.
- Syntax: `{{name}}`, `{{detail.name}}` and `{{#if name}}...{{/if}}` (8 levels).
  Unknown names are empty. Body values are HTML-escaped. Pictures only through
  `cid:image` (alarm scene) and `cid:plate`, wrapped in `hasImage` and
  `hasPlateImage`, and `cid:logo` (the Samtek logo, always available, attached
  by the API only when the HTML uses it). `isHighRisk`, `isMediumRisk` and `isLowRisk` are booleans,
  exactly one true, because a template has no else; `analytic` is the name of
  the analytic and `object` starts with a capital. `422
  EMAIL_TEMPLATE_INVALID` messages start with `Subject:` or `Body:`. The
  preview always renders a sample alarm with high risk and both images.
- The `detail.*` fields are not served by the API. The edge announces them in
  `edge.state.analytics[].event_schemas` (kind to JSON Schema of `detail`, over
  MQTT only; `GET /v1/analytics` on the edge does not carry them). The built-in
  kinds are not in `event_schemas`: `area_dwell` has `stay_seconds` and
  `line_cross` has `direction`. Only scalar properties are offered. The VMS
  keeps them per analytic in the edge status store (`useAlarmEvents`), merged
  over all edges: a template belongs to an analytic, not to an edge, so the
  fields of every edge version are listed and the first type seen for a name
  wins. With no kind chosen the list holds the fields of every kind.

## 2. Analytics database (DuckDB, written by the edge)

Source of truth for the shape is the edge's DDL (`src/adapters/outbound/external/duckdb/duckdb_database.cpp` in
`samtek_edge_new`). The UI types are in `features/dashboard/types.ts`.

### Alarms

`alarm_events`: one row per alarm.

| Field | Type |
|---|---|
| `event_id`, `device_id`, `analytic_id` | VARCHAR |
| `kind`, `title`, `description`, `risk_level` | VARCHAR |
| `perimeter_shape`, `perimeter_name` | VARCHAR (default `''`) |
| `object_label` | VARCHAR |
| `occurred_at` | TIMESTAMP (UTC, no zone) |
| `track_id` | INTEGER (default 0) |
| `score` | FLOAT |
| `frame_width`, `frame_height` | INTEGER |
| `image_path` | VARCHAR (default `''`), relative to `<stats>/evidence`, may have been rotated away |
| `created_at` | TIMESTAMP |

`alarm_details`: extra key/value pairs per alarm, joined by `event_id`.

| Field | Type |
|---|---|
| `event_id`, `detail_key` | VARCHAR |
| `text_value` | VARCHAR, nullable |
| `number_value` | DOUBLE, nullable |
| `item_index` | INTEGER, nullable (only for list values such as `missing_items`; added by the edge migration `addAlarmItemIndex`. **Unconfirmed:** whether it is 0-based) |

Exactly one of `text_value` / `number_value` is set; the other is NULL. `text_value` also carries booleans as `true` / `false`.

### Recognition

`recognition_events`: one row per recognized detection.

| Field | Type |
|---|---|
| `event_id`, `device_id` | VARCHAR |
| `recognizer`, `kind`, `object_label` | VARCHAR |
| `occurred_at` | TIMESTAMP |
| `track_id` | INTEGER (default 0) |
| `score` | FLOAT |
| `x1`, `y1`, `x2`, `y2` | FLOAT (bounding box, **pixels** of `frame_width × frame_height`) |
| `frame_width`, `frame_height` | INTEGER |
| `crop_path` | VARCHAR (default `''`), relative to `<stats>/crops` |
| `created_at` | TIMESTAMP |

Result tables, all joined to `recognition_events` by `event_id`:

- `face_recognition_results`: `person_id`, `person_name`, `person_group` (VARCHAR), `similarity` (FLOAT)
- `face_attribute_results`: `person_gender`, `person_age_group`, `person_mask`, `person_glasses`, `person_emotion` (VARCHAR)
- `license_plate_results`: `plate_number`, `vehicle_type`, `vehicle_color` (VARCHAR)
- `person_seen_results`: `person_id` (VARCHAR), `similarity` (FLOAT), `new_person` (BOOLEAN)

### Other tables the edge writes

- `person_sightings`: `person_id`, `device_id`, `seen_at`, `similarity`, `track_id`, `crop_path`, `created_at`
- `object_counts`: `device_id`, `perimeter_type` (always `'line'`), `perimeter_name`, `direction`, `object_label`,
  `counted_object` (BIGINT), `start_date`, `end_date`, `created_at`. One row per line/direction/class per window; **a window
  with no activity has no row**, so fill zeros in the UI.
- `object_dwellings`: `device_id`, `perimeter_name`, `object_label`, `total_stay_time` (seconds), `total_object`,
  `average_stay_time`, `start_date`, `end_date`, `created_at`
- Embeddings (`face_embeddings`, `person_embeddings`, `person_clip_embeddings`) exist but are not for the UI.

### Indexes

Defined in `duckdb_database.cpp:78-92`. They are plain indexes, not constraints. Filter by these columns first.

- `object_counts (device_id, start_date)`
- `object_dwellings (device_id, start_date)`
- `recognition_events (device_id, occurred_at)`
- `alarm_events (device_id, occurred_at)`
- `person_sightings (person_id)`
- `alarm_events (event_id)`
- `recognition_events (event_id)`

### Value sets

- `risk_level`: `low` | `medium` | `high`. Alarms are only `medium` or `high` (`low` is recognition-internal). There is **no `critical`**.
- `perimeter_shape`: `area` | `line` | `''` (never `polygon`).
- Alarm `kind`: `area_dwell`, `ppe_missing`, `fire_smoke_detected`, `crowd_limit_exceeded`, `worker_absent`, `cat_detected`,
  `phone_call`, `sleep_on_duty`, `motion_detected`, `speed_violation`, `dust_detected`, `face_not_in_whitelist`, `face_stranger`.
  (`line_cross` exists in the edge code but is never written.)
- Recognition `kind`: `face_recognized`, `face_visitor_registered`, `face_attribute`, `license_plate`, `person_seen`.
- Enums: gender `Male|Female`; age group `Child|Teenager|Adult|Elder`; mask/glasses `Yes|No`; emotion `ANGER|DISGUST|FEAR|HAPPINESS|NEUTRAL|SADNESS|SURPRISE`;
  vehicle type `car|motorbike|-`; vehicle color `black|blue|green|red|silver|yellow|-`. `person_group` is free text (`nogroup` for visitors).
- Time: `occurred_at` is processing time in UTC; the app shows Asia/Jakarta. Use `occurred_at`, not `created_at`, for analysis.

---

## 3. Analytics the edge can run

The edge owns the list of analytics. `GET /v1/analytics` on each edge returns every analytic it knows (id, sentence-case label,
group, severity, recognizer, `has_stats`), independent of license and devices. The VMS merges the lists of all edges
(`features/analytic-catalog`), so a new analytic needs no VMS change unless it brings its own screen. Each camera runs exactly one
(`devices.json` -> `analytic.id`, mirrored in `Device.analyticId`).

`people_counting_dwelling`, `vehicle_counting_dwelling`, `ppe_violation`, `ppe_violation_advance`, `fire_smoke`,
`people_crowd_monitoring`, `people_worker_dwelling`, `cat_detection`, `phone_calling`, `people_sleep_on_duty`, `motion`,
`speed_violation`, `dust_spreading`, `face_recognition`, `face_visitor_attendance`, `face_attribute`, `license_plate_recognition`,
`vehicle_license_plate_recognition`, `people_reidentification`, `people_pose` (bbox only: no alarm, no recognition event).

- The parameter form is built from the edge: each analytic announces `params_schema` in `edge.state` (`type`, `enum`,
  `minimum`, `maximum`, `default`, `title`, `description`; `format: "time"` for HH:MM:SS and `x-widget: "slider"` are display
  hints). The VMS keeps no parameter list of its own.
- `analyticParams` (JSON): flat object of bool, number, string or list of strings. Unknown keys are rejected by the edge.
  Every parameter has a default, so none is required. `max_stay_seconds` (integer 0..1000000000, default 0 = off) is one stay
  limit per camera and exists only on `people_counting_dwelling` and `vehicle_counting_dwelling`; any other analytic rejects it.
  It used to be set per area inside `perimeters`, which the edge now rejects. A limit above 0 needs at least one area. The
  VMS drops a leftover `max_stay_seconds` from areas when it saves a camera's perimeters.
- `speed_violation` (edge): no detector and no perimeters. A radar wired to the camera's Alarm In input triggers the
  camera's manual ANPR (LAPI). One `speed_violation` alarm per violation, also when the plate is unread
  (`plate_number` = `-`). It is a normal alarm, not a recognition event. Parameters: `trigger_input`, `attempts`,
  `cooldown_seconds`, `lapi_port`, `radar_speed_kmh`. The edge reads host and credentials from the device `main_url`
  (`sub_url` if empty); without user and password it rejects the analytic. `vehicle_type` is the camera's raw type code,
  not yet mapped to a name. Not verified on a real Uniview camera or radar yet.
  `radar_speed_kmh` (integer 0..300, default 0 = off; also on `speed_violation_match`): when 1..300, each alarm draws
  one whole number from `radar_speed_kmh` to `radar_speed_kmh + 5`, both ends included, once per alarm. The number goes
  to `detail.speed_kmh` (optional; absent when the param is 0) and the alarm `description` becomes
  `Speed radar violation, 63 km/h, plate B1057RY` (or `..., 63 km/h, plate not read`). It is a configured number, not a
  radar measurement. With 0 the `description` is unchanged. The UI only shows `description` as is and does not parse it;
  the param form is built from the edge `ParamSpec`, so it needs no change.
- `perimeters` (JSON): `{ areas: [{ name, polygon: [{x, y}, ...] }], lines: [{ name, line: {x1, y1, x2, y2},
  direction_a_name, direction_b_name }] }`. Coordinates are normalized 0..1. At most 32 areas and 32 lines; a polygon has 3 to 256 points.
- Not stored anywhere (so not available to the UI): PPE "people checked" denominators, real-time occupancy per area,
  heatmap positions, and alarm bounding boxes (`alarm_events` has none).
