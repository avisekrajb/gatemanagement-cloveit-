const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: process.env.EMAIL_PORT,
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            },
            tls: {
                rejectUnauthorized: false
            }
        });
    }

    // Send email with template
    async sendEmail(to, subject, htmlContent, attachments = []) {
        try {
            const mailOptions = {
                from: `"${process.env.EMAIL_FROM_NAME}" <${process.env.EMAIL_FROM}>`,
                to: to,
                subject: subject,
                html: htmlContent,
                attachments: attachments
            };

            const info = await this.transporter.sendMail(mailOptions);
            console.log('Email sent:', info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error('Error sending email:', error);
            return { success: false, error: error.message };
        }
    }

    // 1. Pre-approval request notification to department officer
    async sendPreApprovalRequest(visitor, officerEmail, officerName) {
        const subject = `New Pre-Approval Visitor Request - ${visitor.visitorId}`;
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2c3e50;">New Pre-Approval Visitor Request</h2>
                
                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                    <h3 style="color: #3498db;">Visitor Details</h3>
                    <p><strong>Visitor ID:</strong> ${visitor.visitorId}</p>
                    <p><strong>Name:</strong> ${visitor.name}</p>
                    <p><strong>Phone:</strong> ${visitor.phone}</p>
                    <p><strong>Citizenship No:</strong> ${visitor.citizenshipNo}</p>
                    <p><strong>Purpose:</strong> ${visitor.purpose}</p>
                    <p><strong>Requested Meeting With:</strong> ${visitor.officerToMeet}</p>
                    <p><strong>Visit Date:</strong> ${new Date(visitor.visitDate).toLocaleDateString()}</p>
                </div>
                
                <div style="margin: 20px 0;">
                    <p>Please log in to the Visitor Management System to approve or reject this request.</p>
                    <a href="${process.env.FRONTEND_URL}/department/approvals" 
                       style="background-color: #3498db; color: white; padding: 10px 20px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        Review Request
                    </a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                
                <p style="color: #7f8c8d; font-size: 12px;">
                    This is an automated message from Gate Visitor Management System.
                    Please do not reply to this email.
                </p>
            </div>
        `;

        return await this.sendEmail(officerEmail, subject, htmlContent);
    }

    // 2. Pre-approval status notification to visitor
    async sendPreApprovalStatus(visitor, status, notes = '') {
        const subject = `Your Visit Request has been ${status === 'approved' ? 'Approved' : 'Rejected'}`;
        const statusColor = status === 'approved' ? '#27ae60' : '#e74c3c';
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2c3e50;">Visit Request ${status === 'approved' ? 'Approved' : 'Rejected'}</h2>
                
                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                    <h3 style="color: ${statusColor};">${status === 'approved' ? '✅ Approved' : '❌ Rejected'}</h3>
                    
                    <p><strong>Visitor ID:</strong> ${visitor.visitorId}</p>
                    <p><strong>Name:</strong> ${visitor.name}</p>
                    <p><strong>Department:</strong> ${visitor.department?.name}</p>
                    <p><strong>Officer to Meet:</strong> ${visitor.officerToMeet}</p>
                    <p><strong>Visit Date:</strong> ${new Date(visitor.visitDate).toLocaleDateString()}</p>
                    
                    ${notes ? `<p><strong>Notes:</strong> ${notes}</p>` : ''}
                    
                    ${status === 'approved' ? `
                        <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin-top: 15px;">
                            <p><strong>🎉 Your visit has been approved!</strong></p>
                            <p>Please bring your citizenship document and this approval email to the gate.</p>
                        </div>
                    ` : `
                        <div style="background-color: #f8d7da; padding: 15px; border-radius: 5px; margin-top: 15px;">
                            <p><strong>Your visit request has been rejected.</strong></p>
                            <p>Please contact the department for more information.</p>
                        </div>
                    `}
                </div>
                
                ${status === 'approved' ? `
                    <div style="margin: 20px 0;">
                        <p><strong>QR Code for Gate Entry:</strong></p>
                        <img src="${visitor.qrCode}" alt="QR Code" style="max-width: 200px;" />
                    </div>
                ` : ''}
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                
                <p style="color: #7f8c8d; font-size: 12px;">
                    Gate Visitor Management System<br/>
                    Contact: 01-1234567 | Email: info@municipality.gov.np
                </p>
            </div>
        `;

        // Get visitor email from form or use a default
        const visitorEmail = visitor.email || `${visitor.phone}@gate.visitor.com`; // Fallback
        
        return await this.sendEmail(visitorEmail, subject, htmlContent);
    }

    // 3. Visitor check-in notification to department officer
    async sendCheckInNotification(visitor, officerEmail, officerName) {
        const subject = `Visitor Checked-In: ${visitor.name} (${visitor.visitorId})`;
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2c3e50;">Visitor Checked-In Notification</h2>
                
                <div style="background-color: #e8f4fc; padding: 20px; border-radius: 5px; margin: 20px 0;">
                    <h3 style="color: #3498db;">📋 Visitor Details</h3>
                    <p><strong>Visitor ID:</strong> ${visitor.visitorId}</p>
                    <p><strong>Name:</strong> ${visitor.name}</p>
                    <p><strong>Phone:</strong> ${visitor.phone}</p>
                    <p><strong>Purpose:</strong> ${visitor.purpose}</p>
                    <p><strong>Officer to Meet:</strong> ${visitor.officerToMeet}</p>
                    <p><strong>Check-in Time:</strong> ${new Date(visitor.entryTime).toLocaleString()}</p>
                    <p><strong>Gate Number:</strong> ${visitor.gate?.gateNumber || 'Main Gate'}</p>
                </div>
                
                <div style="margin: 20px 0;">
                    <p>The visitor is waiting for you at the reception.</p>
                    <a href="${process.env.FRONTEND_URL}/department/dashboard" 
                       style="background-color: #3498db; color: white; padding: 10px 20px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        View Dashboard
                    </a>
                </div>
                
                <p style="color: #e74c3c; font-weight: bold;">
                    ⏰ Visitor is waiting. Expected meeting time: ${new Date(visitor.entryTime).toLocaleTimeString()}
                </p>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                
                <p style="color: #7f8c8d; font-size: 12px;">
                    Automated notification from Visitor Management System
                </p>
            </div>
        `;

        return await this.sendEmail(officerEmail, subject, htmlContent);
    }

    // 4. Overdue visitor alert to security & department
    async sendOverdueAlert(visitor, securityEmail, departmentEmail) {
        const subject = `🚨 Overdue Visitor Alert: ${visitor.name} (${visitor.visitorId})`;
        
        const entryTime = new Date(visitor.entryTime);
        const durationHours = Math.floor((new Date() - entryTime) / (1000 * 60 * 60));
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #e74c3c;">🚨 Overdue Visitor Alert</h2>
                
                <div style="background-color: #fde8e8; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 5px solid #e74c3c;">
                    <h3 style="color: #e74c3c;">⚠️ Visitor has exceeded expected duration</h3>
                    
                    <p><strong>Visitor ID:</strong> ${visitor.visitorId}</p>
                    <p><strong>Name:</strong> ${visitor.name}</p>
                    <p><strong>Phone:</strong> ${visitor.phone}</p>
                    <p><strong>Department:</strong> ${visitor.department?.name}</p>
                    <p><strong>Officer:</strong> ${visitor.officerToMeet}</p>
                    <p><strong>Entry Time:</strong> ${entryTime.toLocaleString()}</p>
                    <p><strong>Duration:</strong> ${durationHours} hours (Expected: 2 hours max)</p>
                    <p><strong>Current Location:</strong> ${visitor.gate?.name || 'Unknown'}</p>
                </div>
                
                <div style="margin: 20px 0;">
                    <p><strong>Required Actions:</strong></p>
                    <ul>
                        <li>Contact the department officer: ${visitor.officerToMeet}</li>
                        <li>Check if visitor needs assistance</li>
                        <li>Ensure visitor safety and security</li>
                    </ul>
                    
                    <a href="${process.env.FRONTEND_URL}/visitor/${visitor.visitorId}" 
                       style="background-color: #e74c3c; color: white; padding: 10px 20px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        View Visitor Details
                    </a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                
                <p style="color: #7f8c8d; font-size: 12px;">
                    Security Alert System | Gate Management
                </p>
            </div>
        `;

        // Send to both security and department
        const emails = [securityEmail];
        if (departmentEmail) emails.push(departmentEmail);
        
        return await this.sendEmail(emails.join(','), subject, htmlContent);
    }

    // 5. Daily report to admins
    async sendDailyReport(reportData, adminEmails) {
        const subject = `📊 Daily Visitor Report - ${new Date().toLocaleDateString()}`;
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2c3e50;">📊 Daily Visitor Report</h2>
                <h3 style="color: #3498db;">${new Date().toLocaleDateString()}</h3>
                
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin: 20px 0;">
                    <div style="background-color: #3498db; color: white; padding: 15px; border-radius: 5px; text-align: center;">
                        <h4 style="margin: 0;">Total</h4>
                        <h2 style="margin: 10px 0;">${reportData.totalVisitors}</h2>
                    </div>
                    <div style="background-color: #f39c12; color: white; padding: 15px; border-radius: 5px; text-align: center;">
                        <h4 style="margin: 0;">In Progress</h4>
                        <h2 style="margin: 10px 0;">${reportData.inProgress}</h2>
                    </div>
                    <div style="background-color: #27ae60; color: white; padding: 15px; border-radius: 5px; text-align: center;">
                        <h4 style="margin: 0;">Completed</h4>
                        <h2 style="margin: 10px 0;">${reportData.completed}</h2>
                    </div>
                </div>
                
                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                    <h4>📈 Statistics</h4>
                    <p><strong>Pre-approved Visitors:</strong> ${reportData.preApproved || 0}</p>
                    <p><strong>Walk-in Visitors:</strong> ${reportData.walkin || 0}</p>
                    <p><strong>Overdue Visitors:</strong> ${reportData.overdue || 0}</p>
                    <p><strong>Avg Visit Duration:</strong> ${reportData.avgDuration || 'N/A'} minutes</p>
                </div>
                
                <div style="margin: 20px 0;">
                    <a href="${process.env.FRONTEND_URL}/reports" 
                       style="background-color: #2c3e50; color: white; padding: 10px 20px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        View Detailed Report
                    </a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                
                <p style="color: #7f8c8d; font-size: 12px;">
                    Automated Daily Report | Visitor Management System<br/>
                    Generated: ${new Date().toLocaleString()}
                </p>
            </div>
        `;

        return await this.sendEmail(adminEmails.join(','), subject, htmlContent);
    }

    // 6. New user account creation
    async sendNewUserCredentials(user, password) {
        const subject = `🔐 Your Gate Management System Account`;
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2c3e50;">Welcome to Gate Visitor Management System</h2>
                
                <div style="background-color: #f0f8ff; padding: 20px; border-radius: 5px; margin: 20px 0;">
                    <h3 style="color: #3498db;">Your Account Details</h3>
                    
                    <p><strong>Name:</strong> ${user.name}</p>
                    <p><strong>Email:</strong> ${user.email}</p>
                    <p><strong>Role:</strong> ${user.role.replace('_', ' ').toUpperCase()}</p>
                    <p><strong>Department/Gate:</strong> ${user.department?.name || user.gate?.name || 'N/A'}</p>
                    
                    <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; margin-top: 15px; border: 1px solid #ffeaa7;">
                        <h4 style="color: #856404;">🔑 Temporary Password</h4>
                        <p style="font-size: 18px; font-weight: bold; color: #e74c3c;">${password}</p>
                        <p><small>Please change your password after first login.</small></p>
                    </div>
                </div>
                
                <div style="margin: 20px 0;">
                    <p>Login to the system using the following link:</p>
                    <a href="${process.env.FRONTEND_URL}/login" 
                       style="background-color: #3498db; color: white; padding: 10px 20px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        Login to System
                    </a>
                </div>
                
                <div style="margin: 20px 0; padding: 15px; background-color: #f8f9fa; border-radius: 5px;">
                    <h4>📱 System Access</h4>
                    <p><strong>URL:</strong> ${process.env.FRONTEND_URL}</p>
                    <p><strong>Username:</strong> ${user.email}</p>
                </div>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                
                <p style="color: #7f8c8d; font-size: 12px;">
                    Gate Visitor Management System | IT Department<br/>
                    For assistance, contact: support@municipality.gov.np
                </p>
            </div>
        `;

        return await this.sendEmail(user.email, subject, htmlContent);
    }

    // 7. Emergency override notification
    async sendEmergencyOverrideNotification(visitor, supervisorEmail, reason) {
        const subject = `🚨 EMERGENCY OVERRIDE: ${visitor.name} Granted Access`;
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #e74c3c;">🚨 EMERGENCY OVERRIDE ACTIVATED</h2>
                
                <div style="background-color: #fde8e8; padding: 20px; border-radius: 5px; margin: 20px 0; border: 2px solid #e74c3c;">
                    <h3 style="color: #e74c3c;">⚠️ Security Override Notification</h3>
                    
                    <p><strong>Visitor:</strong> ${visitor.name} (${visitor.visitorId})</p>
                    <p><strong>Emergency Reason:</strong> ${reason}</p>
                    <p><strong>Authorized By:</strong> Security Supervisor</p>
                    <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
                    <p><strong>Gate:</strong> ${visitor.gate?.name || 'Main Gate'}</p>
                    
                    <div style="background-color: #fff3cd; padding: 10px; border-radius: 5px; margin-top: 10px;">
                        <p style="color: #856404; font-weight: bold;">
                            ⚠️ This action has been logged and requires supervisor review.
                        </p>
                    </div>
                </div>
                
                <div style="margin: 20px 0;">
                    <a href="${process.env.FRONTEND_URL}/security/emergency/logs" 
                       style="background-color: #e74c3c; color: white; padding: 10px 20px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        Review Emergency Logs
                    </a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                
                <p style="color: #7f8c8d; font-size: 12px;">
                    Security Audit Trail | Emergency Protocol System
                </p>
            </div>
        `;

        return await this.sendEmail(supervisorEmail, subject, htmlContent);
    }
}

module.exports = new EmailService();