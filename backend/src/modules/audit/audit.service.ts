import { admin,db,type SessionRequest } from '../../common/runtime'

import { Injectable } from '@nestjs/common'

@Injectable()
export class AuditService {
    audits(req:SessionRequest) {
    admin(req)
    return db.auditLog.findMany({orderBy:{createdAt:'desc'},take:100})
  }
}
