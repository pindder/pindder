import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { User } from '../users/schemas/user.schema';
import { ConfigService } from '@nestjs/config';
import { StripeAccount } from '../payments/schemas/stripe-account';
import { AccountTypes } from '@pindder/contracts';
import { DesignDocument } from '../designs/schemas/design.schema';
import { OnEvent } from '@nestjs/event-emitter';
import Stripe from 'stripe';

@Injectable()
export class EmailService {
     private readonly resend: Resend;
     private readonly sender_email: string;
     private logger = new Logger(EmailService.name); 

    constructor(private readonly configService: ConfigService) {
        const apiKey = this.configService.get<string>('RESEND_API_KEY');
        
        if(!apiKey) {
            throw new Error('Missing RESEND_API_KEY environment variable');
        }

        // Initialize Resend with key from environment
        this.resend = new Resend(apiKey);
        
        // Read sender email from environment, fallback if not set
        this.sender_email = this.configService.get<string>(
        'SENDER_EMAIL', 
        'Pindder <hello@pindder.com>'
        );
    }

    async sendWelcomeEmail(to: string, name: string) {
        const { data, error } = await this.resend.emails.send({
        from: this.sender_email,
        to: [to],
        subject: 'Welcome to Pindder',
        html: `
            <h1>Welcome, ${name}!</h1>
            <p>Thanks for signing up.</p>
            <p></p>
        `,
        });

        if (error) {
            this.logger.error('Resend error:', error)
            // throw new InternalServerErrorException('Failed to send email');
            return error;
        }

        return data;
    }

    async sendOneTimeLoginCode(user: User | Tailor, code: string) {
        const { data, error } = await this.resend.emails.send({
            from: this.sender_email,
            to: [user.email],
            subject: 'Login Request: OTP Code',
            html: `
                <h1>Welcome back, ${user.username}!</h1>
                <p>Here is your one time login code. if you have not initiated this request please kindly ignore this message but ensure that your email is secure</p>
                <p>${code}</p>
            `,
        });

        if (error) {
            this.logger.error('Resend error:', error)
            //throw new InternalServerErrorException('Failed to send email');
            return error;
        }

        return data;
    }

    async sendStripeOnboardingMail(user: Tailor, stripeAccount: StripeAccount) {
        const { data, error } = await this.resend.emails.send({
            from: this.sender_email,
            to: [user.email],
            subject: 'Pindder: Complete your payment setup',
            html: `
                <h1>Hello, ${user.username}!</h1>
                <p>We're excited to have you join our growing community of talented tailors and fashion professionals.</p>
                <p>To start receiving payments for orders placed through Pindder, you need to complete your <strong>Stripe Express account setup.</strong></p>
                <p>Stripe is our secure payment partner responsible for processing payments and facilitating payouts directly to your bank account.</p>
                <p><em>Here's what you need to do:</em></p>
                <ol>
                    <li>Click the button below to begin your secure <strong>Stripe Express</strong> onboarding</li>
                    <li>Provide the required personal or business information</li>
                    <li>Complete your identity verification, where required.</li>
                    <li>Add your bank account details for receiving payouts.</li>
                </ol>
                <p><a href=${stripeAccount.onboardingLink}>Complete payment setup</a></p>
                <p>A few things to note:</p>
                <ul>
                    <li>Your payment setup must be completed before you can receieve payouts</li>
                    <li>Ensure that the information you provide is accurate and matches your verification documents.</li>
                    <li>Your banking and identity information are submitted securely through Stripe, not directly to Pindder.</li>
                </ul>
                <p>Once you've completed the setup, you'll be one step closer to receiving payments and growing your business on Pindder.</p>
                <p>Thank you for choosing Pindder. We look forward to helping you taking your business further!</p>
                <p>Warm regards,</p>
                <p><strong>The Pindder Team</strong></p>
            `,
        });

        if (error) {
            this.logger.error('Resend error:', error)
            //throw new InternalServerErrorException('Failed to send email');
            return error;
        }

        return data;
    }

    async sendStripeCompletedSetup(user: Tailor, stripeAccount: StripeAccount) {
        const { data, error } = await this.resend.emails.send({
            from: this.sender_email,
            to: [user.email],
            subject: 'Pindder: Complete your payment setup',
            html: `
                <h1>Hello, ${user.username}!</h1>
                <p>Congratulations! 🎉</p>
                <p>You've successfully completed your Pindder payment account setup.</p>
                <p>We're delighted to have you one step closer to growing your tailoring business on Pindder.</p>
                <p>Your Stripe Express account is now set up, giving you access to manage your payment information, track your earnings, view payouts and manage your banking details.</p>
                <p><em>You can access your payment dashboard using the link below:</em></p>
                <p><a href=${stripeAccount.loginLink}>Access My Payment Dashboard</a></p>
                
                <p>From your dashboard, you can:</p>
                <ul>
                    <li>View your earnings and payment history.</li>
                    <li>Track your payouts and their status.</li>
                    <li>Manage your bank account details.</li>
                    <li>Update your personal or business information.</li>
                    <li>Review your payment account details.</li>
                </ul>
                <p>You're all set with your payment onboarding! Continue setting up your tailoring profile, showcase your work and get ready to connect with customers looking for your services.</p>
                <p>Thank you for being part of Pindder. We're excited to support your journey and help your business reach more customers.</p>
                <p>Warm regards,</p>
                <p><strong>The Pindder Team</strong></p>
                <p><em>Your craft. Your business. More opportunities.</em></p>
            `,
        });

        if (error) {
            this.logger.error('Resend error:', error)
            //throw new InternalServerErrorException('Failed to send email');
            return error;
        }

        return data;
    }

    async sendGenericMail(emails: string[], title: string, content: string) {
        const { data, error } = await this.resend.emails.send({
            from: this.sender_email,
            to: emails,
            subject: title,
            html: content,
        });

        if (error) {
            this.logger.error('Resend error:', error)
            //throw new InternalServerErrorException('Failed to send email');
            return error;
        }

        return data;
    }

    async sendPersonalizedBatchMail(recipients: any, title: string, design: DesignDocument) {
        const emails = recipients.map((recipient: any) => {
            return {
                from: this.sender_email,
                to: recipient.email,
                subject: title,
                html: `
                <p>Hi ${recipient.firstname},</p>
                ${recipient.accountType === AccountTypes.USER ? 
                    `<p>Your style ${design.name} was uploaded successfully to pindder and we have notified the designer of this activity.</p>`:
                    `<p>A new style ${design.name} was uploaded successfully to pindder and you are required to raise a quotation.</p>
                    <a href="https://pindder-web.onrender.com/styles/${design._id}">Click here to view style.</a>
                    `
                }
                <p>We're delighted to have you here on Pindder.</p>
                
                ${recipient.accountType === AccountTypes.TAILOR && `<p>Thank you for being part of Pindder. We're excited to support your journey and help your business reach more customers.</p>`}
                <p>Warm regards,</p>
                <p><strong>The Pindder Team</strong></p>
                <p><em>Your craft. Your business. More opportunities.</em></p>
                `,
            }
        });

        const { data, error } = await this.resend.batch.send(emails);

        if (error) {
            this.logger.error('Resend error:', error)
            return error;
        }

        this.logger.log(data);
        return;
    }

    @OnEvent('subscription.created.sendmail')
    handleSubscriptionCreatedEmail(tailor: Tailor, subscription: Stripe.CustomerSubscriptionCreatedEvent) {
        const sub = subscription.data.object;

        this.resend.emails.send({
            from: this.sender_email,
            to: [tailor.email],
            subject: 'Pindder: Subscription Activated',
            html: `
                <h3>Hello, ${tailor.fullname}!</h3>
                <p>Congratulations! 🎉</p>
                <p>We're excited to have you join our growing community of talented tailors and fashion professionals.</p>
                <p>Your subscription has been activated successfully</p>
                
                <p><a href=${sub.latest_invoice}>Kindly, click this link to download a copy of your invoice.</a></p>
                <p>A few things to note:</p>
                <ul>
                    <li>Your subscription will be automatically renewed at exactly a month from now.</li>
                    <li>If you do not want to be billed automatically on your next cycle, you can click the link to <a href=https://pindder.onrender.com/app/manage-subscription>cancel</a></li>
                    <li>You now have 24/7 access to pindder's customer support services</li>
                </ul>
                
                <p>Thank you for choosing Pindder. We look forward to helping you taking your business further!</p>
                <p>Warm regards,</p>
                <p><strong>The Pindder Team</strong></p>
            `,
        })
        .then(() => { return; })
        .catch((error) => this.logger.error('Resend error:', error))
        .finally(() => this.logger.log(`Customer Subscription Creation Mail Sent`));
    }

    @OnEvent('subscription.cancelled.sendmail')
    async handleSubscriptionCancelledEmail(tailor: Tailor) {
        const { error } = await this.resend.emails.send({
            from: this.sender_email,
            to: [tailor.email],
            subject: 'Pindder: Subscription Activated',
            html: `
                <h3>Hello, ${tailor.fullname}!</h3>
                <p>Congratulations! 🎉</p>
                <p>We're so sad to see you terminate your subscription, we would love to know if this is as a result of poor service or a personal decision.</p>
                <p>Your subscription has been deactivated successfully</p>
                
                <p>Thank you for being a part of Pindder's Journey so far. We wish you farewell and continue to cheer you on!</p>
                <p>Warm regards,</p>
                <p><strong>The Pindder Team</strong></p>
            `,
        });

        if (error) {
            this.logger.error('Resend error:', error)
            //throw new InternalServerErrorException('Failed to send email');
            return error;
        }

        return;
    }

    @OnEvent('quote.created.sendmail')
    async handleQuotationMailNotification(recipient: any, title: string, design: DesignDocument) {
        const { data, error } = await this.resend.emails.send({
            from: this.sender_email,
            to: recipient,
            subject: title,
            html: `
            <p>Hi ${recipient.firstname},</p>
            <p>Your style ${design.name} has been quoted by the designer and you can find the quotation through the link.</p>
            <a href="https://pindder-web.onrender.com/designs/${design._id}/quotes">Click here to view quote.</a>
            
            <p>We're delighted to have you here on Pindder.</p>
            <p>Warm regards,</p>
            <p><strong>The Pindder Team</strong></p>
            `,
        });

        if (error) {
            this.logger.error('Resend error:', error)
            return error;
        }

        this.logger.log(data);
        return;
    }
}