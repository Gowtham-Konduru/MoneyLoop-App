import { Router, Request, Response } from 'express';
import Stripe from 'stripe';
import { JWTUtils } from '../utils/jwt';
import { logger } from '../utils/logger';
import { db } from '../models/Database';

const router = Router();

// Initialize Stripe (optional: falls back to mock mode if key is not provided)
const stripeKey = process.env.STRIPE_SECRET_KEY || '';
let stripe: Stripe | null = null;
if (stripeKey) {
  stripe = new Stripe(stripeKey, {
    apiVersion: '2023-10-16' as any,
  });
  logger.info('Stripe initialized successfully');
} else {
  logger.warn('STRIPE_SECRET_KEY is not defined in .env. Running in mock payment mode.');
}

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// 1. Create checkout session
router.post('/create-checkout-session', async (req: Request, res: Response) => {
  try {
    const { plan } = req.body;

    if (!['pro', 'family'].includes(plan)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid plan type. Must be "pro" or "family".',
        timestamp: new Date().toISOString()
      });
    }

    let planName = 'MoneyLoop Pro';
    let planDesc = 'Complete financial control with AI-powered insights';
    let planPrice = 99; // ₹99

    if (plan === 'family') {
      planName = 'MoneyLoop Family';
      planDesc = 'Manage finances together with up to 5 members';
      planPrice = 299; // ₹299
    }

    // Mock redirection if Stripe key is not configured
    if (!stripe) {
      const mockSessionId = `mock_session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const redirectUrl = `${FRONTEND_URL}/?payment_success=true&plan=${plan}&session_id=${mockSessionId}`;
      logger.info(`[MOCK MODE] Redirecting to success URL: ${redirectUrl}`);
      
      return res.status(200).json({
        success: true,
        message: 'Stripe Mock Session generated successfully',
        data: {
          url: redirectUrl,
          sessionId: mockSessionId
        },
        timestamp: new Date().toISOString()
      });
    }

    // Create real Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'inr',
            product_data: {
              name: planName,
              description: planDesc,
            },
            unit_amount: planPrice * 100, // Amount in paise (₹1 = 100 paise)
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${FRONTEND_URL}/?payment_success=true&plan=${plan}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${FRONTEND_URL}/?payment_cancel=true`,
      metadata: {
        plan,
      }
    });

    res.status(200).json({
      success: true,
      message: 'Stripe Checkout Session created successfully',
      data: {
        url: session.url,
        sessionId: session.id
      },
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    logger.error('Error creating checkout session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create checkout session',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 2. Claim subscription after successful payment
router.post('/claim', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    const token = JWTUtils.extractTokenFromHeader(authHeader);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required',
        timestamp: new Date().toISOString()
      });
    }

    const decoded = JWTUtils.verifyToken(token);
    const userId = parseInt(decoded.userId);

    const user = await db.getUserById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        timestamp: new Date().toISOString()
      });
    }

    const { plan, sessionId } = req.body;

    if (!['pro', 'family'].includes(plan)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid plan type',
        timestamp: new Date().toISOString()
      });
    }

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required',
        timestamp: new Date().toISOString()
      });
    }

    // Verify payment status
    let isPaymentValid = false;

    if (sessionId.startsWith('mock_session_')) {
      logger.info(`[MOCK MODE] Verifying mock payment session: ${sessionId}`);
      isPaymentValid = true;
    } else {
      if (!stripe) {
        return res.status(400).json({
          success: false,
          message: 'Stripe is not configured on server to verify real sessions.',
          timestamp: new Date().toISOString()
        });
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session && session.payment_status === 'paid') {
        isPaymentValid = true;
      }
    }

    if (!isPaymentValid) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed. Session is unpaid.',
        timestamp: new Date().toISOString()
      });
    }

    // Update user's subscription tier
    await db.updateUser(userId, { subscription_tier: plan });

    logger.info(`User ${user.email} (ID: ${userId}) successfully claimed ${plan} subscription.`);

    // Create confirmation notification
    const planLabel = plan === 'pro' ? 'MoneyLoop Pro' : 'MoneyLoop Family';
    await db.createNotification({
      user_id: userId,
      title: `⚡ Premium Plan Activated!`,
      message: `Thank you for upgrading! Your ${planLabel} subscription is now fully active.`,
      type: 'success'
    });

    res.status(200).json({
      success: true,
      message: 'Subscription claimed successfully',
      data: {
        subscriptionTier: plan
      },
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    logger.error('Error claiming subscription:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to claim subscription',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

export default router;
