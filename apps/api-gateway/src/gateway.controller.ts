import { Body, Controller, Get, Headers, Param, Post, Query } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import type { PlaceBetRequest } from '@marble-circuit/shared-types';

@Controller()
export class GatewayController {
  private readonly raceServiceUrl =
    process.env.RACE_SERVICE_URL || 'http://localhost:4110';

  constructor(private readonly http: HttpService) {}

  private userHeaders(userId?: string) {
    return { 'x-user-id': userId || 'demo_user' };
  }

  @Get('jackpot')
  async jackpot() {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/jackpot`),
    );
    return data;
  }

  @Get('creators/:ref')
  async creator(@Param('ref') ref: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/creators/${ref}`),
    );
    return data;
  }

  @Get('health')
  health() {
    return { status: 'ok', service: 'api-gateway' };
  }

  @Get('races/current')
  async getCurrentRace() {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/current`),
    );
    return data;
  }

  @Get('races/:id')
  async getRace(@Param('id') id: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}`),
    );
    return data;
  }

  @Get('races/:id/sync')
  async getRaceSync(@Param('id') id: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}/sync`),
    );
    return data;
  }

  @Get('races/:id/show')
  async getRaceShow(@Param('id') id: string, @Query('brand') brand?: string) {
    const url = brand
      ? `${this.raceServiceUrl}/races/${id}/show?brand=${encodeURIComponent(brand)}`
      : `${this.raceServiceUrl}/races/${id}/show`;
    const { data } = await firstValueFrom(this.http.get(url));
    return data;
  }

  @Get('races/:id/replay')
  async getRaceReplay(@Param('id') id: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}/replay`),
    );
    return data;
  }

  @Get('races/:id/telemetry')
  async getTelemetry(@Param('id') id: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}/telemetry`),
    );
    return data;
  }

  @Get('races/:id/odds')
  async getRaceOdds(@Param('id') id: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}/odds`),
    );
    return data;
  }

  @Post('races/:id/bets')
  async placeBet(
    @Param('id') id: string,
    @Headers('x-user-id') userId: string | undefined,
    @Headers('x-creator-ref') creatorRef: string | undefined,
    @Body() body: PlaceBetRequest,
  ) {
    const { data } = await firstValueFrom(
      this.http.post(`${this.raceServiceUrl}/races/${id}/bets`, body, {
        headers: {
          ...this.userHeaders(userId),
          ...(creatorRef ? { 'x-creator-ref': creatorRef } : {}),
        },
      }),
    );
    return data;
  }

  @Get('races/:id/bets/me')
  async myBets(
    @Param('id') id: string,
    @Headers('x-user-id') userId: string | undefined,
  ) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}/bets/me`, {
        headers: this.userHeaders(userId),
      }),
    );
    return data;
  }

  @Get('races/:id/verify')
  async verifyGet(@Param('id') id: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}/verify`),
    );
    return data;
  }

  @Post('races/:id/verify')
  async verifyPost(@Param('id') id: string) {
    const { data } = await firstValueFrom(
      this.http.post(`${this.raceServiceUrl}/races/${id}/verify`),
    );
    return data;
  }

  @Get('wallet/balance')
  async walletBalance(@Headers('x-user-id') userId: string | undefined) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/wallet/balance`, {
        headers: this.userHeaders(userId),
      }),
    );
    return data;
  }

  @Get('league/standings')
  async leagueStandings() {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/league/standings`),
    );
    return data;
  }

  @Get('marbles/:idOrSlug/profile')
  async marbleProfile(@Param('idOrSlug') idOrSlug: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/marbles/${idOrSlug}/profile`),
    );
    return data;
  }

  @Get('marbles')
  async marbles() {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/marbles`),
    );
    return data;
  }

  @Get('brand')
  async brand(@Query('slug') slug?: string) {
    const url = slug
      ? `${this.raceServiceUrl}/brand?slug=${encodeURIComponent(slug)}`
      : `${this.raceServiceUrl}/brand`;
    const { data } = await firstValueFrom(this.http.get(url));
    return data;
  }

  @Get('races/:id/camera-vote')
  async cameraVote(
    @Param('id') id: string,
    @Headers('x-user-id') userId: string | undefined,
  ) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}/camera-vote`, {
        headers: this.userHeaders(userId),
      }),
    );
    return data;
  }

  @Post('races/:id/camera-vote')
  async castCameraVote(
    @Param('id') id: string,
    @Headers('x-user-id') userId: string | undefined,
    @Body() body: { shotId: string },
  ) {
    const { data } = await firstValueFrom(
      this.http.post(`${this.raceServiceUrl}/races/${id}/camera-vote`, body, {
        headers: this.userHeaders(userId),
      }),
    );
    return data;
  }

  @Get('races/:id/chat')
  async chatHistory(@Param('id') id: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.raceServiceUrl}/races/${id}/chat`),
    );
    return data;
  }

  @Post('races/:id/chat')
  async sendChat(
    @Param('id') id: string,
    @Headers('x-user-id') userId: string | undefined,
    @Body() body: { message: string },
  ) {
    const { data } = await firstValueFrom(
      this.http.post(`${this.raceServiceUrl}/races/${id}/chat`, body, {
        headers: this.userHeaders(userId),
      }),
    );
    return data;
  }

  @Post('wallet/momo/deposit')
  async momoDeposit(
    @Headers('x-user-id') userId: string | undefined,
    @Body() body: { phone: string; amountRwf: number },
  ) {
    const { data } = await firstValueFrom(
      this.http.post(`${this.raceServiceUrl}/wallet/momo/deposit`, body, {
        headers: this.userHeaders(userId),
      }),
    );
    return data;
  }

  @Post('wallet/momo/withdraw')
  async momoWithdraw(
    @Headers('x-user-id') userId: string | undefined,
    @Body() body: { phone: string; amountRwf: number },
  ) {
    const { data } = await firstValueFrom(
      this.http.post(`${this.raceServiceUrl}/wallet/momo/withdraw`, body, {
        headers: this.userHeaders(userId),
      }),
    );
    return data;
  }
}
