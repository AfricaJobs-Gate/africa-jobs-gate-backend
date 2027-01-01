import pool from '../config/db.js';

export const requireAdminPermission = (module, action) => {
  return async (req, res, next) => {
    try {
      const result = await pool.query(
        `
          SELECT
            roles.name AS admin_role,
            role_permissions.is_allowed
          FROM users
          LEFT JOIN admin_roles roles
            ON users.admin_role_id = roles.id
          LEFT JOIN admin_role_permissions role_permissions
            ON role_permissions.admin_role_id = roles.id
          LEFT JOIN admin_permissions permissions
            ON role_permissions.permission_id = permissions.id
          WHERE users.id = $1
            AND users.role = 'admin'
            AND permissions.module = $2
            AND permissions.action = $3
        `,
        [req.user.id, module, action]
      );

      // Confirm the account has an assigned administrator role
      if (!result.rows.length) {
        return res.status(403).json({
          success: false,
          message: 'Administrator permissions could not be verified.',
        });
      }

      // Super Admin always has full access
      if (result.rows.some(row => row.admin_role === 'Super Admin')) {
        return next();
      }

      // Check explicitly granted permissions
      const hasPermission = result.rows.some(
        row => row.is_allowed === true
      );

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to perform this action.',
        });
      }

      next();
    } catch (error) {
      console.error('Admin permission check failed:', error.message);

      return res.status(500).json({
        success: false,
        message: 'Failed to verify administrator permissions.',
      });
    }
  };
};