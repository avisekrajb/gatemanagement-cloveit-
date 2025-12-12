const axios = require('axios');

class SMSService {
  constructor() {
    // Configure your SMS gateway here
    this.apiKey = process.env.SMS_API_KEY;
    this.senderId = process.env.SMS_SENDER_ID;
    this.baseURL = process.env.SMS_GATEWAY_URL || 'https://api.example.com/sms';
  }

  async sendVisitorConfirmation(visitor, department) {
    try {
      const message = `Dear ${visitor.name}, your visit to ${department.name} is confirmed. Visitor ID: ${visitor.visitorId}`;
      
      // For demo, log to console. Replace with actual SMS API call
      console.log('SMS Sent:', {
        to: visitor.phone,
        message: message
      });
      
      return { success: true, message: 'SMS sent successfully' };
    } catch (error) {
      console.error('SMS sending failed:', error);
      return { success: false, error: error.message };
    }
  }

  async sendArrivalAlert(visitor, department, officer) {
    try {
      const message = `Visitor ${visitor.name} (${visitor.visitorId}) has arrived at ${department.name} to meet ${officer}`;
      
      // For demo, log to console
      console.log('Arrival Alert SMS:', {
        message: message
      });
      
      return { success: true, message: 'Arrival alert sent' };
    } catch (error) {
      console.error('Arrival alert SMS failed:', error);
      return { success: false, error: error.message };
    }
  }

  async sendOverstayAlert(visitor) {
    try {
      const message = `Alert: Visitor ${visitor.name} (${visitor.visitorId}) has exceeded expected visit duration. Please check.`;
      
      console.log('Overstay Alert SMS:', {
        to: 'security_phone_number', // Replace with actual number
        message: message
      });
      
      return { success: true, message: 'Overstay alert sent' };
    } catch (error) {
      console.error('Overstay alert SMS failed:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new SMSService();