import {Module} from '@nestjs/common'
import {AuthModule} from './modules/auth/auth.controller'
import {PublicContentModule} from './modules/content/public-content.controller'
import {PublicCatalogModule} from './modules/catalog/public-catalog.controller'
import {PublicRequestsModule} from './modules/requests/public-requests.controller'
import {AccountModule} from './modules/account/account.controller'
import {AdminRequestsModule} from './modules/requests/admin-requests.controller'
import {PaymentsModule} from './modules/payments/payments.controller'
import {UsersModule} from './modules/users/users.controller'
import {AdminContentModule} from './modules/content/admin-content.controller'
import {AuditModule} from './modules/audit/audit.controller'
import {AdminCatalogModule} from './modules/catalog/admin-catalog.controller'
import {DashboardModule} from './modules/dashboard/dashboard.controller'
import {NotificationsModule} from './modules/notifications/notifications.controller'
import {CruisesModule} from './modules/cruises/cruises.controller'
import {FlightsModule} from './modules/flights/flights.controller'

@Module({imports:[AuthModule,PublicContentModule,PublicCatalogModule,FlightsModule,PublicRequestsModule,AccountModule,AdminRequestsModule,PaymentsModule,UsersModule,AdminContentModule,AuditModule,AdminCatalogModule,DashboardModule,NotificationsModule,CruisesModule]})
export class AppModule {}
