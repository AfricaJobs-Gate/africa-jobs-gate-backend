
import pool from '../config/db.js';

export const requireSuperAdmin = async (req, res, next) => {
  try {
    const result = await pool.query(
      `
        SELECT admin_roles.name AS admin_role
        FROM users
        INNER JOIN admin_roles
          ON users.admin_role_id = admin_roles.id
        WHERE users.id = $1
          AND users.role = 'admin'
      `,
      [req.user.id]
    );

    if (
      !result.rows.length ||
      result.rows[0].admin_role !== 'Super Admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Only Super Admins can perform this action.',
      });
    }

    next();
  } catch (error) {
    console.error('Super Admin authorization error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to verify administrator permissions.',
    });
  }
};
