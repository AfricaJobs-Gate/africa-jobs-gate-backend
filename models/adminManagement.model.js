
import pool from '../config/db.js';
import { createAdminActivityLog } from './adminActivityLog.model.js';

// Fetch all administrator roles
export const getAllAdminRoles = async () => {
  const result = await pool.query(`
    SELECT
      roles.id,
      roles.name,
      roles.description,
      roles.is_system,
      roles.created_at,
      roles.updated_at,
      COUNT(DISTINCT users.id)::INTEGER AS administrator_count
    FROM admin_roles roles
    LEFT JOIN users
      ON users.admin_role_id = roles.id
      AND users.role = 'admin'
    GROUP BY roles.id
    ORDER BY roles.created_at ASC
  `);

  return result.rows;
};

// Fetch one administrator role and its permissions
export const getAdminRoleById = async (roleId) => {
  const roleResult = await pool.query(
    `
      SELECT
        id,
        name,
        description,
        is_system,
        created_at,
        updated_at
      FROM admin_roles
      WHERE id = $1
    `,
    [roleId]
  );

  if (!roleResult.rows.length) {
    return null;
  }

  const permissionsResult = await pool.query(
    `
      SELECT
        permissions.id,
        permissions.module,
        permissions.action,
        permissions.description,
        role_permissions.is_allowed
      FROM admin_permissions permissions
      LEFT JOIN admin_role_permissions role_permissions
        ON role_permissions.permission_id = permissions.id
        AND role_permissions.admin_role_id = $1
      ORDER BY permissions.module ASC, permissions.action ASC
    `,
    [roleId]
  );

  return {
    ...roleResult.rows[0],
    permissions: permissionsResult.rows,
  };
};

// Update permissions assigned to an administrator role
export const updateAdminRolePermissions = async (
  roleId,
  permissions,
  admin
) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const roleResult = await client.query(
      `
        SELECT id, name
        FROM admin_roles
        WHERE id = $1
        FOR UPDATE
      `,
      [roleId]
    );

    if (!roleResult.rows.length) {
      await client.query('ROLLBACK');
      return null;
    }

    const role = roleResult.rows[0];

    if (role.name === 'Super Admin') {
      throw new Error('SUPER_ADMIN_PERMISSIONS_LOCKED');
    }

    const permissionIds = permissions.map(
      permission => permission.permissionId
    );

    const permissionResult = await client.query(
      `
        SELECT id
        FROM admin_permissions
        WHERE id = ANY($1::uuid[])
      `,
      [permissionIds]
    );

    if (permissionResult.rows.length !== permissionIds.length) {
      throw new Error('INVALID_PERMISSION_IDS');
    }

    const previousPermissionsResult = await client.query(
      `
        SELECT permission_id, is_allowed
        FROM admin_role_permissions
        WHERE admin_role_id = $1
      `,
      [roleId]
    );

    const previousPermissions = previousPermissionsResult.rows;

    for (const permission of permissions) {
      await client.query(
        `
          INSERT INTO admin_role_permissions (
            admin_role_id,
            permission_id,
            is_allowed
          )
          VALUES ($1, $2, $3)
          ON CONFLICT (admin_role_id, permission_id)
          DO UPDATE SET is_allowed = EXCLUDED.is_allowed
        `,
        [roleId, permission.permissionId, permission.isAllowed]
      );
    }

    await createAdminActivityLog(
      {
        adminId: admin.id,
        adminName: admin.full_name,
        adminEmail: admin.email,
        adminRole: admin.admin_role_name,
        action: 'admin_role_permissions_updated',
        module: 'admin_management',
        description: `Updated permissions for the administrator role "${role.name}".`,
        targetId: role.id,
        targetName: role.name,
        metadata: {
          previousPermissions,
          newPermissions: permissions,
        },
      },
      client
    );

    await client.query('COMMIT');

    return await getAdminRoleById(roleId);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Fetch administrator accounts and their assigned internal roles
export const getAllAdministrators = async () => {
  const result = await pool.query(`
    SELECT
      users.id,
      users.full_name,
      users.email,
      users.is_active,
      users.created_at,
      roles.id AS admin_role_id,
      roles.name AS admin_role_name
    FROM users
    LEFT JOIN admin_roles roles
      ON users.admin_role_id = roles.id
    WHERE users.role = 'admin'
    ORDER BY users.created_at ASC
  `);

  return result.rows;
};

// Assign an internal role to an administrator account
export const assignAdminRole = async (userId, roleId, admin) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Find and lock the administrator account
    const userResult = await client.query(
      `
        SELECT id, full_name, email, role, admin_role_id
        FROM users
        WHERE id = $1
        FOR UPDATE
      `,
      [userId]
    );

    const targetAdmin = userResult.rows[0];

    if (!targetAdmin || targetAdmin.role !== 'admin') {
      await client.query('ROLLBACK');
      return { error: 'ADMIN_NOT_FOUND' };
    }

    // Find the new administrator role
    const roleResult = await client.query(
      `
        SELECT id, name
        FROM admin_roles
        WHERE id = $1
      `,
      [roleId]
    );

    if (!roleResult.rows.length) {
      await client.query('ROLLBACK');
      return { error: 'ROLE_NOT_FOUND' };
    }

    const newRole = roleResult.rows[0];

    // Find the current role
    const currentRoleResult = await client.query(
      `
        SELECT id, name
        FROM admin_roles
        WHERE id = $1
      `,
      [targetAdmin.admin_role_id]
    );

    const previousRole = currentRoleResult.rows[0] || null;

    // Prevent demoting the last Super Admin
    if (
      previousRole?.name === 'Super Admin' &&
      newRole.name !== 'Super Admin'
    ) {
      const superAdminCountResult = await client.query(
        `
          SELECT COUNT(*)::int AS count
          FROM users
          INNER JOIN admin_roles
            ON users.admin_role_id = admin_roles.id
          WHERE users.role = 'admin'
            AND admin_roles.name = 'Super Admin'
        `
      );

      if (superAdminCountResult.rows[0].count <= 1) {
        await client.query('ROLLBACK');
        return { error: 'LAST_SUPER_ADMIN' };
      }
    }

    // Assign the new role
    await client.query(
      `
        UPDATE users
        SET admin_role_id = $1
        WHERE id = $2
      `,
      [roleId, userId]
    );

    // Record the change only when the role actually changes
    if (targetAdmin.admin_role_id !== newRole.id) {
      await createAdminActivityLog(
        {
          adminId: admin.id,
          adminName: admin.full_name,
          adminEmail: admin.email,
          adminRole: admin.admin_role_name,
          action: 'administrator_role_changed',
          module: 'admin_management',
          description: `Changed ${targetAdmin.full_name}'s administrator role from "${previousRole?.name || 'Unassigned'}" to "${newRole.name}".`,
          targetId: targetAdmin.id,
          targetName: targetAdmin.full_name,
          targetEmail: targetAdmin.email,
          targetRole: 'admin',
          metadata: {
            previousRole: previousRole?.name || null,
            newRole: newRole.name,
          },
        },
        client
      );
    }

    await client.query('COMMIT');

    return {
      userId,
      adminRoleId: newRole.id,
      adminRoleName: newRole.name,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};