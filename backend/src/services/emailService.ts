import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Check if email credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || process.env.EMAIL_USER === 'your_email@gmail.com') {
      logger.warn('Email credentials not configured. Email service will be disabled. Please set EMAIL_USER and EMAIL_PASS in .env file');
      this.transporter = null as any;
      return;
    }

    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // Verify connection on startup
    this.verifyConnection();
  }

  private async verifyConnection(): Promise<void> {
    if (!this.transporter) return;
    
    try {
      await this.transporter.verify();
      logger.info('Email service connection verified successfully');
    } catch (error) {
      logger.error('Email service connection failed:', error);
    }
  }

  async sendOtpEmail(email: string, otp: string): Promise<boolean> {
    if (!this.transporter) {
      logger.warn(`Email service not configured. OTP for ${email}: ${otp}`);
      return true; // Return true to avoid blocking the flow
    }

    try {
      const mailOptions = {
        from: `"MoneyLoop Finance" <${process.env.EMAIL_USER || process.env.EMAIL_FROM}>`,
        to: email,
        subject: 'Password Reset OTP - MoneyLoop Finance',
        html: `
          <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px;">
              <h1 style="color: white; margin: 0; font-size: 28px;">MoneyLoop Finance</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">AI-Powered Financial Management</p>
            </div>
            
            <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; text-align: center; border-left: 4px solid #667eea;">
              <h2 style="color: #333; margin: 0 0 20px 0; font-size: 24px;">Password Reset Request</h2>
              <p style="color: #666; margin: 0 0 30px 0; font-size: 16px; line-height: 1.5;">
                You requested to reset your password. Use the One-Time Password (OTP) below to proceed:
              </p>
              
              <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px dashed #667eea;">
                <p style="color: #666; margin: 0 0 10px 0; font-size: 14px; font-weight: 600;">YOUR OTP CODE</p>
                <p style="color: #667eea; margin: 0; font-size: 36px; font-weight: bold; letter-spacing: 5px; font-family: 'Courier New', monospace;">${otp}</p>
              </div>
              
              <p style="color: #999; margin: 20px 0 0 0; font-size: 14px;">
                This OTP will expire in <strong>5 minutes</strong>.
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding: 20px; background: #f1f3f4; border-radius: 10px;">
              <p style="color: #666; margin: 0 0 15px 0; font-size: 14px;">
                <strong>Security Notice:</strong> Never share this OTP with anyone.
              </p>
              <p style="color: #999; margin: 0; font-size: 12px;">
                If you didn't request this password reset, please ignore this email or contact our support team.
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
              <p style="color: #999; margin: 0; font-size: 12px;">
                © 2026 MoneyLoop Finance. All rights reserved.
              </p>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      logger.info(`OTP email sent successfully to ${email}`, { messageId: result.messageId });
      return true;
    } catch (error) {
      logger.error(`Failed to send OTP email to ${email}:`, error);
      return false;
    }
  }

  async sendPasswordResetConfirmation(email: string, username?: string, resetTime?: string): Promise<boolean> {
    if (!this.transporter) {
      logger.warn(`Email service not configured. Password reset confirmation for ${email}`);
      return true; // Return true to avoid blocking the flow
    }

    const displayName = username || email.split('@')[0];
    const displayTime = resetTime || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    try {
      const mailOptions = {
        from: `"MoneyLoop Finance" <${process.env.EMAIL_USER || process.env.EMAIL_FROM}>`,
        to: email,
        subject: '🔑 Password Changed Successfully - MoneyLoop Finance',
        html: `
          <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f8;">

            <!-- Header -->
            <div style="background: linear-gradient(135deg, #065f46 0%, #047857 50%, #059669 100%); padding: 36px 30px; border-radius: 16px 16px 0 0; text-align: center;">
              <div style="display: inline-block; background: rgba(255,255,255,0.15); border-radius: 12px; padding: 10px 20px; margin-bottom: 12px;">
                <span style="font-size: 28px;">🔑</span>
              </div>
              <h1 style="color: white; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px;">MoneyLoop Finance</h1>
              <p style="color: rgba(255,255,255,0.65); margin: 8px 0 0 0; font-size: 14px;">AI-Powered Financial Management</p>
            </div>

            <!-- Body -->
            <div style="background: #ffffff; padding: 36px 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">

              <h2 style="color: #1a1a2e; margin: 0 0 8px 0; font-size: 22px; font-weight: 700;">Password Changed Successfully</h2>
              <p style="color: #6b7280; margin: 0 0 28px 0; font-size: 15px; line-height: 1.6;">
                Hi <strong style="color: #1a1a2e;">${displayName}</strong>, your MoneyLoop Finance account password has been successfully updated.
              </p>

              <!-- Change Details Card -->
              <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 1px solid #bbf7d0; border-radius: 12px; padding: 24px; margin: 0 0 28px 0;">
                <p style="color: #15803d; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; margin: 0 0 16px 0;">SECURITY ACTIVITY</p>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 40%;">
                      <span style="margin-right: 8px;">👤</span> Account
                    </td>
                    <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600;">${email}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; border-top: 1px solid #bbf7d0;">
                      <span style="margin-right: 8px;">🕒</span> Changed At
                    </td>
                    <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600; border-top: 1px solid #bbf7d0;">${displayTime}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; border-top: 1px solid #bbf7d0;">
                      <span style="margin-right: 8px;">🔒</span> Action
                    </td>
                    <td style="padding: 8px 0; border-top: 1px solid #bbf7d0;">
                      <span style="background: #dcfce7; color: #15803d; font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 20px;">Password Reset via OTP</span>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Security Warning -->
              <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 20px; margin: 0 0 28px 0;">
                <p style="color: #c2410c; font-size: 13px; font-weight: 700; margin: 0 0 8px 0;">⚠️ Didn't request this change?</p>
                <p style="color: #92400e; font-size: 13px; margin: 0; line-height: 1.6;">
                  If you did not reset your password, your account may be compromised. Please contact support immediately and do not use this account until it is secured.
                </p>
              </div>

              <!-- Next step info -->
              <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 16px 20px; margin: 0 0 28px 0;">
                <p style="color: #1e40af; font-size: 13px; margin: 0; line-height: 1.6;">
                  <strong>✅ What's next?</strong> You can now sign in to MoneyLoop Finance with your new password. A separate login alert will be sent every time you access your account.
                </p>
              </div>

              <!-- CTA Button -->
              <div style="text-align: center; margin: 32px 0 8px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}"
                   style="background: linear-gradient(135deg, #059669 0%, #047857 100%);
                          color: white;
                          padding: 14px 36px;
                          text-decoration: none;
                          border-radius: 10px;
                          font-weight: 700;
                          display: inline-block;
                          font-size: 15px;
                          letter-spacing: 0.3px;
                          box-shadow: 0 4px 14px rgba(5,150,105,0.35);">
                  🔐 Sign In Now
                </a>
              </div>
            </div>

            <!-- Spam Notice -->
            <div style="text-align: center; padding: 16px 20px; margin-top: 8px; background: #fef9c3; border-radius: 10px;">
              <p style="color: #854d0e; margin: 0; font-size: 12px; font-weight: 600;">
                📬 Not seeing our emails? Check your Spam or Promotions folder and mark us as safe.
              </p>
            </div>

            <!-- Footer -->
            <div style="text-align: center; padding: 24px 20px 10px 20px;">
              <p style="color: #9ca3af; margin: 0 0 6px 0; font-size: 12px;">
                <strong>MoneyLoop Finance</strong> — Secure &amp; Intelligent Money Management
              </p>
              <p style="color: #d1d5db; margin: 0; font-size: 11px;">
                This is an automated security notification. Please do not reply to this email.
              </p>
              <p style="color: #d1d5db; margin: 8px 0 0 0; font-size: 11px;">© 2026 MoneyLoop Finance. All rights reserved.</p>
            </div>

          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      logger.info(`Password reset confirmation email sent to ${email}`, { messageId: result.messageId });
      return true;
    } catch (error) {
      logger.error(`Failed to send password reset confirmation to ${email}:`, error);
      return false;
    }
  }


  async sendWelcomeEmail(email: string, username: string): Promise<boolean> {
    if (!this.transporter) {
      logger.warn(`Email service not configured. Welcome email for ${email}`);
      return true; // Return true to avoid blocking the flow
    }

    try {
      const mailOptions = {
        from: `"MoneyLoop Finance" <${process.env.EMAIL_USER || process.env.EMAIL_FROM}>`,
        to: email,
        subject: 'Welcome to MoneyLoop Finance! 🎉',
        html: `
          <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px;">
              <h1 style="color: white; margin: 0; font-size: 28px;">MoneyLoop Finance</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">AI-Powered Financial Management</p>
            </div>
            
            <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; text-align: center; border-left: 4px solid #667eea;">
              <h2 style="color: #333; margin: 0 0 20px 0; font-size: 24px;">Welcome to MoneyLoop Finance! 🎉</h2>
              <p style="color: #666; margin: 0 0 30px 0; font-size: 16px; line-height: 1.5;">
                Dear <strong>${username}</strong>,<br><br>
                Thank you for joining MoneyLoop Finance! Your account has been successfully created. We're excited to help you take control of your financial future with our AI-powered insights and intelligent budget tracking.
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" 
                   style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                          color: white; 
                          padding: 12px 30px; 
                          text-decoration: none; 
                          border-radius: 6px; 
                          font-weight: 600; 
                          display: inline-block;
                          font-size: 16px;">
                  Get Started with Your Dashboard
                </a>
              </div>
              
              <div style="text-align: left; margin: 30px 0; padding: 20px; background: white; border-radius: 8px;">
                <h3 style="color: #333; margin: 0 0 15px 0; font-size: 18px;">What's Next?</h3>
                <ul style="color: #666; margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.8;">
                  <li>Set up your budget categories</li>
                  <li>Add your income and expenses</li>
                  <li>Explore AI-powered financial insights</li>
                  <li>Track your spending patterns</li>
                </ul>
              </div>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding: 20px; background: #f1f3f4; border-radius: 10px;">
              <p style="color: #666; margin: 0 0 15px 0; font-size: 14px;">
                <strong>Need Help?</strong> Our support team is here to assist you.
              </p>
              <p style="color: #999; margin: 0; font-size: 12px;">
                If you have any questions, feel free to reach out to our support team.
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
              <p style="color: #999; margin: 0; font-size: 12px;">
                © 2026 MoneyLoop Finance. All rights reserved.
              </p>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      logger.info(`Welcome email sent successfully to ${email}`, { messageId: result.messageId });
      return true;
    } catch (error) {
      logger.error(`Failed to send welcome email to ${email}:`, error);
      return false;
    }
  }

  async sendLoginNotification(email: string, username: string, loginTime: string): Promise<boolean> {
    if (!this.transporter) {
      logger.warn(`Email service not configured. Login notification for ${email}`);
      return true; // Return true to avoid blocking the flow
    }

    try {
      const mailOptions = {
        from: `"MoneyLoop Finance" <${process.env.EMAIL_USER || process.env.EMAIL_FROM}>`,
        to: email,
        subject: '🔐 New Login Detected - MoneyLoop Finance',
        html: `
          <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f8;">

            <!-- Header -->
            <div style="background: linear-gradient(135deg, #0f3460 0%, #16213e 50%, #1a1a2e 100%); padding: 36px 30px; border-radius: 16px 16px 0 0; text-align: center;">
              <div style="display: inline-block; background: rgba(255,255,255,0.1); border-radius: 12px; padding: 10px 20px; margin-bottom: 12px;">
                <span style="font-size: 28px;">🔐</span>
              </div>
              <h1 style="color: white; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px;">MoneyLoop Finance</h1>
              <p style="color: rgba(255,255,255,0.65); margin: 8px 0 0 0; font-size: 14px;">AI-Powered Financial Management</p>
            </div>

            <!-- Body -->
            <div style="background: #ffffff; padding: 36px 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">

              <h2 style="color: #1a1a2e; margin: 0 0 8px 0; font-size: 22px; font-weight: 700;">New Login Detected</h2>
              <p style="color: #6b7280; margin: 0 0 28px 0; font-size: 15px; line-height: 1.6;">
                Hi <strong style="color: #1a1a2e;">${username}</strong>, a new login was detected on your MoneyLoop Finance account.
              </p>

              <!-- Login Details Card -->
              <div style="background: linear-gradient(135deg, #f8faff 0%, #f0f4ff 100%); border: 1px solid #e0e7ff; border-radius: 12px; padding: 24px; margin: 0 0 28px 0;">
                <p style="color: #6366f1; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; margin: 0 0 16px 0;">LOGIN DETAILS</p>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 40%;">
                      <span style="margin-right: 8px;">👤</span> Account
                    </td>
                    <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600;">${email}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; border-top: 1px solid #e0e7ff;">
                      <span style="margin-right: 8px;">🕒</span> Login Time
                    </td>
                    <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600; border-top: 1px solid #e0e7ff;">${loginTime}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; border-top: 1px solid #e0e7ff;">
                      <span style="margin-right: 8px;">✅</span> Status
                    </td>
                    <td style="padding: 8px 0; border-top: 1px solid #e0e7ff;">
                      <span style="background: #dbeafe; color: #1d4ed8; font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 20px;">Session Started</span>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Security Warning -->
              <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 20px; margin: 0 0 28px 0;">
                <p style="color: #c2410c; font-size: 13px; font-weight: 700; margin: 0 0 8px 0;">⚠️ Wasn't this you?</p>
                <p style="color: #92400e; font-size: 13px; margin: 0; line-height: 1.6;">
                  If you did not sign in, your account may be compromised. Please change your password immediately to secure your account.
                </p>
              </div>

              <!-- CTA Buttons -->
              <div style="text-align: center; margin: 32px 0 8px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" 
                   style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); 
                          color: white; 
                          padding: 14px 32px; 
                          text-decoration: none; 
                          border-radius: 10px; 
                          font-weight: 700; 
                          display: inline-block;
                          font-size: 15px;
                          margin-right: 12px;
                          box-shadow: 0 4px 14px rgba(99,102,241,0.35);">
                  🏠 Go to Dashboard
                </a>
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" 
                   style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); 
                          color: white; 
                          padding: 14px 32px; 
                          text-decoration: none; 
                          border-radius: 10px; 
                          font-weight: 700; 
                          display: inline-block;
                          font-size: 15px;
                          box-shadow: 0 4px 14px rgba(220,38,38,0.3);">
                  🔒 Secure Account
                </a>
              </div>
            </div>

            <!-- Spam Notice -->
            <div style="text-align: center; padding: 16px 20px; margin-top: 8px; background: #fef9c3; border-radius: 10px;">
              <p style="color: #854d0e; margin: 0; font-size: 12px; font-weight: 600;">
                📬 Not seeing our emails? Check your <strong>Spam</strong> or <strong>Promotions</strong> folder and mark us as safe sender.
              </p>
            </div>

            <!-- Footer -->
            <div style="text-align: center; padding: 24px 20px 10px 20px;">
              <p style="color: #9ca3af; margin: 0 0 6px 0; font-size: 12px;">
                <strong>MoneyLoop Finance</strong> — Secure &amp; Intelligent Money Management
              </p>
              <p style="color: #d1d5db; margin: 0; font-size: 11px;">
                This is an automated security notification. MoneyLoop will never ask for your password.
              </p>
              <p style="color: #d1d5db; margin: 8px 0 0 0; font-size: 11px;">© 2026 MoneyLoop Finance. All rights reserved.</p>
            </div>

          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      logger.info(`Login notification email sent to ${email}`, { messageId: result.messageId });
      return true;
    } catch (error) {
      logger.error(`Failed to send login notification to ${email}:`, error);
      return false;
    }
  }

  async sendLogoutNotification(email: string, username: string, logoutTime: string): Promise<boolean> {
    if (!this.transporter) {
      logger.warn(`Email service not configured. Logout notification for ${email}`);
      return true;
    }

    try {
      const mailOptions = {
        from: `"MoneyLoop Finance" <${process.env.EMAIL_USER || process.env.EMAIL_FROM}>`,
        to: email,
        subject: 'You Have Been Logged Out - MoneyLoop Finance',
        html: `
          <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f8;">

            <!-- Header -->
            <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 36px 30px; border-radius: 16px 16px 0 0; text-align: center;">
              <div style="display: inline-block; background: rgba(255,255,255,0.1); border-radius: 12px; padding: 10px 20px; margin-bottom: 12px;">
                <span style="font-size: 28px;">🔓</span>
              </div>
              <h1 style="color: white; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px;">MoneyLoop Finance</h1>
              <p style="color: rgba(255,255,255,0.65); margin: 8px 0 0 0; font-size: 14px;">AI-Powered Financial Management</p>
            </div>

            <!-- Body -->
            <div style="background: #ffffff; padding: 36px 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">

              <h2 style="color: #1a1a2e; margin: 0 0 8px 0; font-size: 22px; font-weight: 700;">Logout Confirmed</h2>
              <p style="color: #6b7280; margin: 0 0 28px 0; font-size: 15px; line-height: 1.6;">
                Hi <strong style="color: #1a1a2e;">${username}</strong>, you have been successfully logged out of your MoneyLoop Finance account.
              </p>

              <!-- Logout Details Card -->
              <div style="background: linear-gradient(135deg, #f8faff 0%, #f0f4ff 100%); border: 1px solid #e0e7ff; border-radius: 12px; padding: 24px; margin: 0 0 28px 0;">
                <p style="color: #6366f1; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; margin: 0 0 16px 0;">LOGOUT DETAILS</p>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 40%;">
                      <span style="margin-right: 8px;">👤</span> Account
                    </td>
                    <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600;">${email}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; border-top: 1px solid #e0e7ff;">
                      <span style="margin-right: 8px;">🕒</span> Logout Time
                    </td>
                    <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600; border-top: 1px solid #e0e7ff;">${logoutTime}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; border-top: 1px solid #e0e7ff;">
                      <span style="margin-right: 8px;">✅</span> Status
                    </td>
                    <td style="padding: 8px 0; border-top: 1px solid #e0e7ff;">
                      <span style="background: #dcfce7; color: #16a34a; font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 20px;">Session Ended</span>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Security Warning -->
              <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 20px; margin: 0 0 28px 0;">
                <p style="color: #c2410c; font-size: 13px; font-weight: 700; margin: 0 0 8px 0;">⚠️ Didn't log out yourself?</p>
                <p style="color: #92400e; font-size: 13px; margin: 0; line-height: 1.6;">
                  If you did not initiate this logout, someone may have accessed your account. Please log in immediately and change your password to secure your account.
                </p>
              </div>

              <!-- CTA Button -->
              <div style="text-align: center; margin: 32px 0 8px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" 
                   style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); 
                          color: white; 
                          padding: 14px 36px; 
                          text-decoration: none; 
                          border-radius: 10px; 
                          font-weight: 700; 
                          display: inline-block;
                          font-size: 15px;
                          letter-spacing: 0.3px;
                          box-shadow: 0 4px 14px rgba(99,102,241,0.35);">
                  🔐 Log Back In
                </a>
              </div>
            </div>

            <!-- Footer -->
            <div style="text-align: center; padding: 24px 20px 10px 20px;">
              <p style="color: #9ca3af; margin: 0 0 6px 0; font-size: 12px;">
                <strong>MoneyLoop Finance</strong> — Secure &amp; Intelligent Money Management
              </p>
              <p style="color: #d1d5db; margin: 0; font-size: 11px;">
                This is an automated security notification. Please do not reply to this email.
              </p>
              <p style="color: #d1d5db; margin: 8px 0 0 0; font-size: 11px;">© 2026 MoneyLoop Finance. All rights reserved.</p>
            </div>

          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      logger.info(`Logout notification email sent to ${email}`, { messageId: result.messageId });
      return true;
    } catch (error) {
      logger.error(`Failed to send logout notification to ${email}:`, error);
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.transporter) {
      logger.warn('Email service not configured');
      return false;
    }
    
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      logger.error('Email service test connection failed:', error);
      return false;
    }
  }
}

export const emailService = new EmailService();
