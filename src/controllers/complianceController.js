const Visitor = require('../models/Visitor');
const Department = require('../models/Department');
const Gate = require('../models/Gate');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// Get Compliance Dashboard
exports.getComplianceDashboard = async (req, res) => {
    try {
        // Only admin and super_admin can access
        if (!['admin', 'super_admin'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Access denied. Only administrators can view compliance dashboard.'
            });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        const fiveYearsAgo = new Date();
        fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);

        // Get statistics
        const [
            totalVisitors,
            todayVisitors,
            activeVisitors,
            overdueVisitors,
            pendingApprovals,
            activeEmergencies,
            totalDepartments,
            totalGates,
            totalUsers,
            archivedRecords,
            eligibleForArchive,
            auditLogsCount
        ] = await Promise.all([
            Visitor.countDocuments(),
            Visitor.countDocuments({ entryTime: { $gte: today, $lt: tomorrow } }),
            Visitor.countDocuments({ status: 'in_progress' }),
            Visitor.countDocuments({ 
                status: 'in_progress',
                entryTime: { $lt: sixHoursAgo }
            }),
            Visitor.countDocuments({ 
                status: 'pending_approval',
                visitType: 'pre_approved'
            }),
            Visitor.countDocuments({
                visitType: 'emergency',
                emergencyStatus: { $in: ['pending', 'active', 'escalated'] }
            }),
            Department.countDocuments({ isActive: true }),
            Gate.countDocuments({ isActive: true }),
            User.countDocuments({ isActive: true }),
            Visitor.countDocuments({ recordStatus: 'archived' }),
            Visitor.countDocuments({
                status: 'completed',
                exitTime: { $lt: fiveYearsAgo },
                recordStatus: 'active'
            }),
            AuditLog.countDocuments()
        ]);

        // Calculate compliance score
        const complianceScore = totalVisitors > 0 
            ? Math.round((archivedRecords / totalVisitors) * 100) 
            : 100;

        const dashboardData = {
            success: true,
            timestamp: new Date(),
            generatedBy: req.user.name,
            role: req.user.role,
            governmentSeal: 'Nepal Government Visitor Management System',
            
            summary: {
                totalVisitors,
                todayVisitors,
                activeVisitors,
                overdueVisitors,
                pendingApprovals,
                activeEmergencies,
                totalDepartments,
                totalGates,
                totalUsers,
                auditLogsCount
            },
            
            compliance: {
                retentionStatus: {
                    archived: archivedRecords,
                    eligibleForArchive: eligibleForArchive,
                    percentageArchived: totalVisitors > 0 
                        ? ((archivedRecords / totalVisitors) * 100).toFixed(2) 
                        : '0.00',
                    complianceScore,
                    status: complianceScore >= 90 ? 'compliant' : 'attention_required'
                },
                score: complianceScore,
                status: complianceScore >= 90 ? 'compliant' : 'attention_required'
            },
            
            quickActions: [
                {
                    action: 'generate_daily_report',
                    label: 'Generate Daily Report',
                    description: 'Create official daily report',
                    icon: '📅',
                    color: 'primary'
                },
                {
                    action: 'archive_old_records',
                    label: 'Archive Old Records',
                    description: 'Archive records older than 5 years',
                    icon: '🗄️',
                    color: 'warning',
                    count: eligibleForArchive
                },
                {
                    action: 'export_compliance_data',
                    label: 'Export Compliance Data',
                    description: 'Export for government audit',
                    icon: '📊',
                    color: 'success'
                },
                {
                    action: 'view_audit_trail',
                    label: 'View Audit Trail',
                    description: 'Complete system audit log',
                    icon: '📋',
                    color: 'info'
                }
            ],
            
            recentActivities: []
        };

        res.json(dashboardData);

    } catch (error) {
        console.error('Error in compliance dashboard:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch compliance dashboard data',
            details: error.message
        });
    }
};

// Generate Compliance Report
exports.generateComplianceReport = async (req, res) => {
    try {
        if (!['admin', 'super_admin'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Access denied. Only administrators can generate compliance reports.'
            });
        }

        const { startDate, endDate, reportType = 'comprehensive' } = req.body;

        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                error: 'Start date and end date are required'
            });
        }

        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        // Get visitors data
        const visitors = await Visitor.find({
            entryTime: { $gte: start, $lte: end }
        })
        .populate('department', 'name code')
        .populate('gate', 'gateNumber name')
        .populate('checkInBy', 'name email');

        const report = {
            success: true,
            reportType,
            period: { startDate, endDate },
            totalVisitors: visitors.length,
            statistics: {
                completed: visitors.filter(v => v.status === 'completed').length,
                inProgress: visitors.filter(v => v.status === 'in_progress').length,
                pending: visitors.filter(v => v.status === 'pending_approval').length,
                preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
                walkin: visitors.filter(v => v.visitType === 'walkin').length,
                emergency: visitors.filter(v => v.visitType === 'emergency').length
            },
            governmentMetadata: {
                generatedFor: 'Nepal Government - Ministry of Communications and Information Technology',
                reportType: 'Official Compliance Report',
                referenceNumber: `GOV-VMS-${Date.now()}`,
                retentionPeriod: '5 Years',
                applicableAct: 'Nepal Public Records Act',
                generatedBy: req.user.name,
                generatedAt: new Date()
            },
            message: 'Compliance report generated successfully'
        };

        res.json(report);

    } catch (error) {
        console.error('Error generating compliance report:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate compliance report'
        });
    }
};

// Archive Old Records
exports.archiveOldRecords = async (req, res) => {
    try {
        if (!['admin', 'super_admin'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Access denied. Only administrators can archive records.'
            });
        }

        const { batchSize = 100, confirm = false } = req.body;

        if (!confirm) {
            // Preview mode
            const fiveYearsAgo = new Date();
            fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);

            const recordsToArchive = await Visitor.find({
                status: 'completed',
                exitTime: { $lt: fiveYearsAgo },
                recordStatus: 'active'
            })
            .sort({ exitTime: 1 })
            .limit(batchSize)
            .select('visitorId name exitTime department purpose')
            .populate('department', 'name');

            const preview = {
                totalCount: recordsToArchive.length,
                oldestRecord: recordsToArchive[0]?.exitTime || null,
                newestRecord: recordsToArchive[recordsToArchive.length - 1]?.exitTime || null,
                records: recordsToArchive.map(record => ({
                    visitorId: record.visitorId,
                    name: record.name,
                    exitDate: record.exitTime,
                    department: record.department?.name || 'Unknown',
                    purpose: record.purpose.substring(0, 50) + '...'
                })),
                confirmationRequired: true
            };

            return res.json({
                success: true,
                message: 'Preview of records to archive',
                preview
            });
        }

        res.json({
            success: true,
            message: 'Archive functionality will be implemented',
            totalProcessed: 0,
            archivedCount: 0
        });

    } catch (error) {
        console.error('Error archiving records:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to archive records'
        });
    }
};

// Export Compliance Data
exports.exportComplianceData = async (req, res) => {
    try {
        if (!['admin', 'super_admin'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Access denied. Only administrators can export compliance data.'
            });
        }

        const { format = 'json', startDate, endDate } = req.query;

        const start = startDate ? new Date(startDate) : new Date();
        start.setHours(0, 0, 0, 0);
        const end = endDate ? new Date(endDate) : new Date();
        end.setHours(23, 59, 59, 999);

        const visitors = await Visitor.find({
            entryTime: { $gte: start, $lte: end }
        })
        .populate('department', 'name')
        .populate('gate', 'gateNumber');

        const exportData = {
            exportType: 'government_compliance',
            timestamp: new Date(),
            period: { startDate: start.toISOString().split('T')[0], endDate: end.toISOString().split('T')[0] },
            statistics: {
                totalVisitors: visitors.length
            },
            metadata: {
                generatedBy: req.user.name,
                governmentSeal: 'Nepal Government',
                reference: `GOV-EXPORT-${Date.now()}`
            }
        };

        res.json(exportData);

    } catch (error) {
        console.error('Error exporting compliance data:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to export compliance data'
        });
    }
};

// Get Audit Trail
exports.getAuditTrail = async (req, res) => {
    try {
        if (!['admin', 'super_admin'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Access denied. Only administrators can view audit trails.'
            });
        }

        const { startDate, endDate, page = 1, limit = 50 } = req.query;

        let filter = {};

        if (startDate && endDate) {
            filter.timestamp = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [logs, total] = await Promise.all([
            AuditLog.find(filter)
                .populate('userId', 'name email role')
                .sort({ timestamp: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            AuditLog.countDocuments(filter)
        ]);

        res.json({
            success: true,
            logs,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit))
        });

    } catch (error) {
        console.error('Error fetching audit trail:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch audit trail'
        });
    }
};

module.exports = exports;