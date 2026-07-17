import { ConfigService } from '@nestjs/config';
import { BadRequestException, Injectable } from '@nestjs/common';
import nodemailer from 'nodemailer';
import Mail from 'nodemailer/lib/mailer';

@Injectable()
export class EmailService {
  private EMAIL_APP: string;
  private EMAIL_APP_PASS: string;
  private APPLICATION_NAME: string;

  constructor(private readonly configService: ConfigService) {
    this.EMAIL_APP = this.configService.get<string>('EMAIL_APP') as string;
    this.EMAIL_APP_PASS = this.configService.get<string>(
      'EMAIL_APP_PASS',
    ) as string;
    this.APPLICATION_NAME = this.configService.get<string>(
      'APPLICATION_NAME',
    ) as string;
  }

  async sendEmail({
    to,
    cc,
    bcc,
    subject,
    html,
    attachments = [],
  }: Mail.Options): Promise<void> {
    if (!to && !cc && !bcc) {
      throw new BadRequestException('Invalid Recipent');
    }
    if (!(html as string)?.length && !attachments?.length) {
      throw new BadRequestException('Invalid mail content');
    }

    // Create a transporter using Ethereal test credentials.
    // For production, replace with your actual SMTP server details.
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: this.EMAIL_APP,
        pass: this.EMAIL_APP_PASS,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    const info = await transporter.sendMail({
      to,
      cc,
      bcc,
      subject,
      attachments,
      html,
      from: `"${this.APPLICATION_NAME} 💖" <${this.EMAIL_APP}>`,
    });

    console.log('Message sent:', info.messageId);
  }

  emailTemplete({ code, title }: { code: number; title: string }) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
</head>

<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:30px 15px;">
<tr>
<td align="center">

<table width="600" cellpadding="0" cellspacing="0"
style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">

<tr>
<td
align="center"
style="background:#630E2B;padding:25px;color:#ffffff;">
<h1 style="margin:0;font-size:26px;">
${title}
</h1>
</td>
</tr>

<tr>
<td align="center" style="padding:40px 30px;">

<p style="
margin:0;
font-size:16px;
line-height:26px;
color:#555555;
">
Use the verification code below to continue.
</p>

<div style="
margin:30px auto;
display:inline-block;
background:#f7f1f4;
border:2px solid #630E2B;
border-radius:10px;
padding:15px 35px;
font-size:32px;
font-weight:bold;
letter-spacing:6px;
color:#630E2B;
">
${code}
</div>

<p style="
margin-top:20px;
font-size:14px;
color:#777777;
line-height:24px;
">
This code is valid for a limited time.
</p>

<p style="
margin-top:10px;
font-size:13px;
color:#999999;
">
If you didn't request this code, simply ignore this email.
</p>

</td>
</tr>

<tr>
<td
align="center"
style="
background:#fafafa;
padding:20px;
border-top:1px solid #eeeeee;
">

<p style="
margin:0;
font-size:12px;
color:#888888;
">
© 2026 Your Company. All rights reserved.
</p>

</td>
</tr>

</table>

</td>
</tr>
</table>

</body>
</html>
`;
  }

  // const transporter = nodemailer.createTransport({ service:"gmail", auth: { user: EMAIL_APP, pass: EMAIL_APP_PASS }, });
}
