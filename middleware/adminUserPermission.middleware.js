import pool from '../config/db.js';

const getPermissionModule = (userRole) => {
  const permissionModules = {
    job_seeker: 'job_seekers',
    employer: 'employers',
    admin: 'admin_management',
  };

  return permissionModules[userRole] || null;
};

const checkAdminPermission = async (adminId, module, action) => {
  const result = await pool.query(
    `SELECT
       roles.name AS admin_role,
       role_permissions.is_allowed
     FROM users
     LEFT JOIN admin_roles roles
       ON users.admin_role_id = roles.id
     LEFT JOIN admin_role_permissions role_permissions
       ON role_permissions.admin_role_id = roles.id
     LEFT JOIN admin_permissions permissions
       ON role_permissions.permission_id = permissions.id
       AND permissions.module = $2
       AND permissions.action = $3
     WHERE users.id = $1
       AND users.role = 'admin'`,
    [adminId, module, action]
  );

  if (result.rows.some(row => row.admin_role === 'Super Admin')) {
    return true;
  }

  return result.rows.some(row => row.is_allowed === true);
};

const isSuperAdmin = async (adminId) => {
  const result = await pool.query(
    `SELECT 1
     FROM users
     INNER JOIN admin_roles
       ON users.admin_role_id = admin_roles.id
     WHERE users.id = $1
       AND users.role = 'admin'
       AND admin_roles.name = 'Super Admin'`,
    [adminId]
  );

  return result.rows.length > 0;
};

// Check permissions when retrieving the user list
export const requireUserListPermission = async (req, res, next) => {
  try {
    const requestedRole = req.query.role;

    // Unfiltered user lists are restricted to Super Admins
    if (!requestedRole) {
    const hasSuperAdminRole = await isSuperAdmin(req.user.id);

      if (!hasSuperAdminRole) {
        return res.status(403).json({
          success: false,
          message: 'Only Super Admins can view all user accounts.',
        });
      }

      return next();
    }

    const permissionModule = getPermissionModule(requestedRole);

    if (!permissionModule) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user role filter.',
      });
    }

    const hasPermission = await checkAdminPermission(
      req.user.id,
      permissionModule,
      'view'
    );

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view these user accounts.',
      });
    }

    next();
  } catch (error) {
    console.error('User list permission check failed:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to verify user permissions.',
    });
  }
};

// Check permissions when retrieving or updating one specific user
export const requireSpecificUserPermission = (action) => {
  return async (req, res, next) => {
    try {
      const userResult = await pool.query(
        `SELECT role
         FROM users
         WHERE id = $1`,
        [req.params.id]
      );

      if (!userResult.rows.length) {
        return res.status(404).json({
          success: false,
          message: 'User not found.',
        });
      }

      const permissionModule = getPermissionModule(
        userResult.rows[0].role
      );

      if (!permissionModule) {
        return res.status(400).json({
          success: false,
          message: 'Unable to determine the user permission module.',
        });
      }

      const hasPermission = await checkAdminPermission(
        req.user.id,
        permissionModule,
        action
      );

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to perform this action on this user.',
        });
      }

      next();
    } catch (error) {
      console.error('Specific user permission check failed:', error.message);

      res.status(500).json({
        success: false,
        message: 'Failed to verify user permissions.',
      });
    }
  };
};