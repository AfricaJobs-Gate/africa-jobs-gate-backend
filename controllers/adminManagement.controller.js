
import {
  getAllAdminRoles,
  getAdminRoleById,
  updateAdminRolePermissions,
  getAllAdministrators,
  assignAdminRole,
} from '../models/adminManagement.model.js';

// Fetch all administrator roles
export const fetchAdminRoles = async (req, res) => {
  try {
    const roles = await getAllAdminRoles();

    res.status(200).json({
      success: true,
      count: roles.length,
      data: roles,
    });
  } catch (error) {
    console.error('Error fetching administrator roles:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch administrator roles.',
    });
  }
};

// Fetch one role and its permissions
export const fetchAdminRoleById = async (req, res) => {
  try {
    const { id } = req.params;

    const role = await getAdminRoleById(id);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Administrator role not found.',
      });
    }

    res.status(200).json({
      success: true,
      data: role,
    });
  } catch (error) {
    console.error('Error fetching administrator role:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch administrator role.',
    });
  }
};

// Update permissions for an administrator role
export const changeAdminRolePermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body || {};

    if (!Array.isArray(permissions) || permissions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'A non-empty permissions array is required.',
      });
    }

    const permissionIds = new Set();

    for (const permission of permissions) {
      if (
        !permission ||
        typeof permission.permissionId !== 'string' ||
        !permission.permissionId.trim() ||
        typeof permission.isAllowed !== 'boolean'
      ) {
        return res.status(400).json({
          success: false,
          message: 'Each permission must contain a valid permissionId and boolean isAllowed.',
        });
      }

      if (permissionIds.has(permission.permissionId)) {
        return res.status(400).json({
          success: false,
          message: 'Duplicate permission IDs are not allowed.',
        });
      }

      permissionIds.add(permission.permissionId);
    }

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    const hasInvalidPermissionId = permissions.some(
      ({ permissionId }) =>
        typeof permissionId !== 'string' || !uuidRegex.test(permissionId)
    );

    if (hasInvalidPermissionId) {
      return res.status(400).json({
        success: false,
        message: 'One or more permission IDs are invalid.',
      });
    }

    const role = await updateAdminRolePermissions(id, permissions, req.user);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Administrator role not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Administrator permissions updated successfully.',
      data: role,
    });
  } catch (error) {
    if (error.message === 'INVALID_PERMISSION_IDS') {
      return res.status(400).json({
        success: false,
        message: 'One or more permission IDs do not exist.',
      });
    }

    if (error.message === 'SUPER_ADMIN_PERMISSIONS_LOCKED') {
      return res.status(403).json({
        success: false,
        message: 'Super Admin permissions cannot be modified.',
      });
    }

    console.error('Error updating administrator permissions:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to update administrator permissions.',
    });
  }
};

// Fetch administrator accounts
export const fetchAllAdministrators = async (req, res) => {
  try {
    const administrators = await getAllAdministrators();

    res.status(200).json({
      success: true,
      count: administrators.length,
      data: administrators,
    });
  } catch (error) {
    console.error('Error fetching administrators:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch administrator accounts.',
    });
  }
};

// Assign an internal role to an administrator account
export const changeAdministratorRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { roleId } = req.body || {};

    if (!roleId || typeof roleId !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'A valid roleId is required.',
      });
    }

    // Prevent administrators from changing their own internal role
    if (id === req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You cannot change your own administrator role.',
      });
    }

    const result = await assignAdminRole(id, roleId, req.user);

    if (result.error === 'ADMIN_NOT_FOUND') {
      return res.status(404).json({
        success: false,
        message: 'Administrator account not found.',
      });
    }

    if (result.error === 'ROLE_NOT_FOUND') {
      return res.status(404).json({
        success: false,
        message: 'Administrator role not found.',
      });
    }

    if (result.error === 'LAST_SUPER_ADMIN') {
  return res.status(403).json({
    success: false,
    message: 'You cannot demote the last Super Admin.',
  });
}

    res.status(200).json({
      success: true,
      message: 'Administrator role assigned successfully.',
      data: result,
    });
  } catch (error) {
    console.error('Error assigning administrator role:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to assign administrator role.',
    });
  }
};