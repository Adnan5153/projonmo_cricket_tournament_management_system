import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { TournamentPermissionGuard } from './guards/tournament-permission.guard';

// Development/test ephemeral fallback avoids hardcoding a static secret while
// env.schema.ts requires JWT_ACCESS_SECRET in staging/production.
const EPHEMERAL_DEV_SECRET = randomBytes(48).toString('base64url');

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_ACCESS_SECRET ?? EPHEMERAL_DEV_SECRET,
        signOptions: {
          algorithm: 'HS256',
          expiresIn: Number(process.env.JWT_ACCESS_TTL_SECONDS) || 900,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RolesGuard, TournamentPermissionGuard],
  exports: [AuthService, JwtModule, JwtAuthGuard, RolesGuard, TournamentPermissionGuard],
})
export class AuthModule {}
