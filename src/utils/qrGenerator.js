const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

class QRGenerator {
    static async generateForVisitor(visitorData) {
        try {
            // Create data object
            const qrData = {
                visitorId: visitorData.visitorId,
                name: visitorData.name,
                entryTime: visitorData.entryTime,
                gate: visitorData.gate,
                purpose: visitorData.purpose
            };
            
            // Generate QR code
            const qrCode = await QRCode.toDataURL(JSON.stringify(qrData));
            return qrCode;
            
        } catch (error) {
            throw new Error(`QR Generation failed: ${error.message}`);
        }
    }
    
    static async generateGatePass(visitorData) {
        try {
            const passData = {
                type: 'GATE_PASS',
                visitorId: visitorData.visitorId,
                name: visitorData.name,
                department: visitorData.department?.name,
                officerToMeet: visitorData.officerToMeet,
                validFrom: visitorData.entryTime,
                validUntil: new Date(visitorData.entryTime.getTime() + 4 * 60 * 60 * 1000), // 4 hours
                gate: visitorData.gate?.gateNumber
            };
            
            return await QRCode.toDataURL(JSON.stringify(passData));
        } catch (error) {
            throw new Error(`Gate Pass generation failed: ${error.message}`);
        }
    }
}

module.exports = QRGenerator;