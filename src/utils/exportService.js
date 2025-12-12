const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class ExportService {
  async exportToExcel(visitors, filters = {}) {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Visitors Report');
      
      // Add headers
      worksheet.columns = [
        { header: 'Visitor ID', key: 'visitorId', width: 15 },
        { header: 'Name', key: 'name', width: 20 },
        { header: 'Phone', key: 'phone', width: 15 },
        { header: 'Citizenship No', key: 'citizenshipNo', width: 15 },
        { header: 'Visitor Type', key: 'visitorType', width: 15 },
        { header: 'Department', key: 'department', width: 20 },
        { header: 'Officer', key: 'officerToMeet', width: 20 },
        { header: 'Purpose', key: 'purpose', width: 25 },
        { header: 'Entry Time', key: 'entryTime', width: 20 },
        { header: 'Exit Time', key: 'exitTime', width: 20 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Gate', key: 'gate', width: 10 }
      ];
      
      // Add data
      visitors.forEach(visitor => {
        worksheet.addRow({
          visitorId: visitor.visitorId,
          name: visitor.name,
          phone: visitor.phone,
          citizenshipNo: visitor.citizenshipNo,
          visitorType: visitor.visitorType,
          department: visitor.department?.name || 'N/A',
          officerToMeet: visitor.officerToMeet,
          purpose: visitor.purpose,
          entryTime: visitor.entryTime ? new Date(visitor.entryTime).toLocaleString() : 'N/A',
          exitTime: visitor.exitTime ? new Date(visitor.exitTime).toLocaleString() : 'N/A',
          status: visitor.status,
          gate: visitor.gate?.gateNumber || 'N/A'
        });
      });
      
      // Add filters info
      worksheet.addRow([]);
      worksheet.addRow(['Report Filters:']);
      Object.entries(filters).forEach(([key, value]) => {
        worksheet.addRow([`${key}: ${value}`]);
      });
      worksheet.addRow([`Generated: ${new Date().toLocaleString()}`]);
      
      // Generate file
      const fileName = `visitors_report_${Date.now()}.xlsx`;
      const filePath = path.join('exports', fileName);
      
      await workbook.xlsx.writeFile(filePath);
      
      return {
        success: true,
        filePath,
        fileName
      };
    } catch (error) {
      console.error('Excel export failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async exportToPDF(visitors, filters = {}) {
    return new Promise((resolve, reject) => {
      try {
        const fileName = `visitors_report_${Date.now()}.pdf`;
        const filePath = path.join('exports', fileName);
        
        const doc = new PDFDocument({ margin: 50 });
        const stream = fs.createWriteStream(filePath);
        
        doc.pipe(stream);
        
        // Header
        doc.fontSize(20).text('Visitor Management System Report', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
        doc.moveDown();
        
        // Filters
        doc.fontSize(10).text('Filters Applied:');
        Object.entries(filters).forEach(([key, value]) => {
          doc.text(`${key}: ${value}`);
        });
        doc.moveDown();
        
        // Table headers
        const tableTop = doc.y;
        const headers = ['Visitor ID', 'Name', 'Phone', 'Department', 'Status', 'Entry Time'];
        const columnWidths = [80, 100, 80, 100, 60, 100];
        
        headers.forEach((header, i) => {
          doc.fontSize(9).font('Helvetica-Bold').text(header, 50 + columnWidths.slice(0, i).reduce((a, b) => a + b, 0), tableTop, {
            width: columnWidths[i],
            align: 'left'
          });
        });
        
        doc.moveDown();
        
        // Table data
        let y = doc.y;
        visitors.forEach((visitor, index) => {
          if (y > 700) { // New page if needed
            doc.addPage();
            y = 50;
          }
          
          const row = [
            visitor.visitorId,
            visitor.name,
            visitor.phone,
            visitor.department?.name || 'N/A',
            visitor.status,
            visitor.entryTime ? new Date(visitor.entryTime).toLocaleString() : 'N/A'
          ];
          
          row.forEach((cell, i) => {
            doc.fontSize(8).font('Helvetica').text(cell, 50 + columnWidths.slice(0, i).reduce((a, b) => a + b, 0), y, {
              width: columnWidths[i],
              align: 'left'
            });
          });
          
          y += 20;
        });
        
        // Footer
        doc.fontSize(10).text(`Total Visitors: ${visitors.length}`, 50, y + 20);
        
        doc.end();
        
        stream.on('finish', () => {
          resolve({
            success: true,
            filePath,
            fileName
          });
        });
        
        stream.on('error', (error) => {
          reject({
            success: false,
            error: error.message
          });
        });
      } catch (error) {
        reject({
          success: false,
          error: error.message
        });
      }
    });
  }
}

module.exports = new ExportService();