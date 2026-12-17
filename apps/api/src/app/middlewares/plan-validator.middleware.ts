import { HttpException, HttpStatus, Injectable, NestMiddleware } from '@nestjs/common';
import { SubscriptionService } from '../subscriptions/subscription.service';

@Injectable()
export class PlanValidatorMiddleware implements NestMiddleware {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  async use(req: any, res: any, next: () => void) {
    const subscription = await this.subscriptionService.findOne(req.body.tailor);

    if(!subscription) {
      return;
    }

    switch(subscription.data.plan.name) {
      case 'bronze':
        this.checkPlanLimit(subscription.data.plan.name)
        .then((res) => {
          return next();
        })
        .catch((error: any) => {
          console.log(error);
          throw new HttpException(``, HttpStatus.LOCKED)
        });
        break;
      default: 
        next();
    }

    next();
  }

  async checkPlanLimit(plan: string): Promise<boolean> {
    try {
      return true;
    } catch(error: any) {
      console.log(error);
      return false;
    }
  }
}
