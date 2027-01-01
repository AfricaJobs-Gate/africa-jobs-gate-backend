
import express from 'express';
import {
  fetchPendingOpportunities,
  approveOpportunityByAdmin,
  rejectOpportunityByAdmin,
  fetchAllOpportunities,
  fetchAllUsers,
  fetchUserById,
  changeUserStatus,
  fetchPendingEmployers,
  fetchAllEmployers,
  reviewEmployer,
  fetchConsultingEnquiries,
  changeConsultingEnquiryStatus,
  fetchAdminDashboardStats,
  fetchAdminActivityLogs,
  fetchAdminAnalytics,
  fetchAllApplications,
  fetchAllReports,
  fetchAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  changeAdminCategoryStatus,
  
} from '../controllers/admin.controller.js';
import {
  fetchAdminSettings,
  updateAdministratorSettings,
  updateWorkspaceName
} from '../controllers/adminSettings.controller.js';

import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { requireSuperAdmin } from '../middleware/superAdmin.middleware.js';
import {
  requireUserListPermission,
  requireSpecificUserPermission,
} from '../middleware/adminUserPermission.middleware.js';

import { requireAdminPermission } from '../middleware/adminPermission.middleware.js';

const router = express.Router();

// All admin routes require authentication and admin access
router.use(protect, authorize('admin'));


// Get all pending opportunities
router.get(
  '/opportunities/pending',
  requireAdminPermission('opportunities', 'view'),
  fetchPendingOpportunities
);

// Approve a pending opportunity
router.patch(
  '/opportunities/:id/approve',
  requireAdminPermission('opportunities', 'manage'),
  approveOpportunityByAdmin
);

// Reject a pending opportunity
router.patch(
  '/opportunities/:id/reject',
  requireAdminPermission('opportunities', 'manage'),
  rejectOpportunityByAdmin
);

// Get all opportunities
router.get(
  '/opportunities',
  requireAdminPermission('opportunities', 'view'),
  fetchAllOpportunities
);
  
// Get users according to the administrator's viewing permissions
router.get(
  '/users',
  requireUserListPermission,
  fetchAllUsers
);

// Get one user according to the administrator's viewing permissions
router.get(
  '/users/:id',
  requireSpecificUserPermission('view'),
  fetchUserById
);

// Activate or deactivate a user according to management permissions
router.patch(
  '/users/:id/status',
  requireSpecificUserPermission('manage'),
  changeUserStatus
);

// Get employers awaiting verification
router.get(
  '/employers',
  requireAdminPermission('employers', 'view'),
  fetchAllEmployers
);

router.get(
  '/employers/pending',
  requireAdminPermission('employers', 'view'),
  fetchPendingEmployers
);

// Verify or reject an employer
router.patch(
  '/employers/:id/verification',
  requireAdminPermission('employers', 'manage'),
  reviewEmployer
);

// Get all consulting enquiries
router.get(
  '/consulting-enquiries',
  requireAdminPermission('consulting_enquiries', 'view'),
  fetchConsultingEnquiries
);

// Update consulting enquiry status
router.patch(
  '/consulting-enquiries/:id/status',
  requireAdminPermission('consulting_enquiries', 'manage'),
  changeConsultingEnquiryStatus
);

// Get admin dashboard statistics
router.get(
  '/dashboard/stats',
  requireAdminPermission('dashboard', 'view'),
  fetchAdminDashboardStats
);

// Get admin activity logs
router.get(
  '/dashboard/activity-logs',
  requireAdminPermission('dashboard', 'view'),
  fetchAdminActivityLogs
);

// Get admin analytics
router.get(
  '/analytics',
  requireAdminPermission('dashboard', 'view'),
  fetchAdminAnalytics
);

// Get all applications
router.get(
  '/applications',
  requireAdminPermission('applications', 'view'),
  fetchAllApplications
);

// Get reports
router.get(
  '/reports',
  requireAdminPermission('reports', 'view'),
  fetchAllReports
);

// Category management
router.get(
  '/categories',
  requireAdminPermission('opportunities', 'view'),
  fetchAdminCategories
);

router.post(
  '/categories',
  requireAdminPermission('opportunities', 'manage'),
  createAdminCategory
);

router.patch(
  '/categories/:id',
  requireAdminPermission('opportunities', 'manage'),
  updateAdminCategory
);

router.patch(
  '/categories/:id/status',
  requireAdminPermission('opportunities', 'manage'),
  changeAdminCategoryStatus
);

import {
  fetchAdminRoles,
  fetchAdminRoleById,
  changeAdminRolePermissions,
  fetchAllAdministrators,
  changeAdministratorRole
} from '../controllers/adminManagement.controller.js';



// Administrator management
// Administrator management
router.get(
  '/management/roles',
  requireAdminPermission('admin_management', 'view'),
  fetchAdminRoles
);

router.get(
  '/management/roles/:id',
  requireAdminPermission('admin_management', 'view'),
  fetchAdminRoleById
);

router.patch(
  '/management/roles/:id/permissions',
  requireSuperAdmin,
  changeAdminRolePermissions
);

router.get(
  '/management/administrators',
  requireAdminPermission('admin_management', 'view'),
  fetchAllAdministrators
);

// Assign an internal role to an administrator account
router.patch(
  '/management/administrators/:id/role',
  requireSuperAdmin,
  changeAdministratorRole
);

router.get(
  '/settings',
  requireAdminPermission('settings', 'view'),
  fetchAdminSettings
);
router.patch(
  '/settings',
  requireAdminPermission('settings', 'manage'),
  updateAdministratorSettings
);

router.patch(
  '/settings/workspace',
  requireSuperAdmin,
  updateWorkspaceName
);



export default router;
