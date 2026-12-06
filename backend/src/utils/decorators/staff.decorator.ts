import { SetMetadata } from '@nestjs/common'

export const STAFF_KEY = 'staff'
export const Staff = () => SetMetadata(STAFF_KEY, true)
