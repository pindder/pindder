import { Controller, Param, Sse } from '@nestjs/common';
import { StreamerService } from './streamer.service';

@Controller('streams')
export class StreamsController {
    constructor(private readonly streamService: StreamerService) {}

    @Sse('balance/:user_id')
    streamCurrentBalance(@Param('user_id') user_id: string) {
        return this.streamService.streamUserBalance(user_id);
    }

    @Sse('notifications/:user_id')
    streamNotifications(@Param('user_id') user_id: string) {
        return this.streamService.streamNotifications(user_id);
    }

    @Sse('brand-updates/:user_id')
    streamBrandUpdates(@Param('user_id') user_id: string) {
        return this.streamService.streamBrandUpdates(user_id);
    }

    @Sse('tailor-updates/:user_id')
    streamTailorUpdates(@Param('user_id') user_id: string) {
        return this.streamService.streamTailorUpdates(user_id);
    }

    @Sse('customer-updates/:user_id')
    streamCustomerUpdates(@Param('user_id') user_id: string) {
        return this.streamService.streamCustomerUpdates(user_id);
    }

    @Sse('subscription/:user_id')
    streamSubscription(@Param('user_id') user_id: string) {
        return this.streamService.streamSubscription(user_id);
    }
}
