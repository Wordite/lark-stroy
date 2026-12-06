import { Injectable, ExecutionContext } from '@nestjs/common'
import { ThrottlerGuard } from '@nestjs/throttler'

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Get real IP from X-Forwarded-For header (nginx/proxy)
    const forwardedFor = req.headers['x-forwarded-for']
    if (forwardedFor) {
      // X-Forwarded-For can contain multiple IPs: client, proxy1, proxy2
      // The first one is the real client IP
      const ips = forwardedFor.split(',').map((ip: string) => ip.trim())
      return ips[0]
    }

    // Fallback to x-real-ip header
    const realIp = req.headers['x-real-ip']
    if (realIp) {
      return realIp
    }

    // Final fallback to connection IP
    return req.ip || req.connection?.remoteAddress || 'unknown'
  }
}
