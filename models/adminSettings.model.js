
import pool from '../config/db.js';
import { createAdminActivityLog } from './adminActivityLog.model.js';

// Fetch shared workspace preferences
export const getWorkspaceSettings = async () => {
  const result = await pool.query(
    `SELECT workspace_name, updated_at
     FROM workspace_settings
     WHERE id = 1`
  );

  return result.rows[0] || null;
};

// Fetch individual administrator preferences
export const getAdminSettings = async (userId, detectedTimezone) => {
  const result = await pool.query(
    `
      INSERT INTO admin_settings (user_id, timezone)
      VALUES ($1, $2)
      ON CONFLICT (user_id)
      DO UPDATE SET
        timezone = COALESCE(
          admin_settings.timezone,
          EXCLUDED.timezone
        )
      RETURNING
        timezone,
        display_language,
        notify_new_listings,
        notify_new_reports,
        weekly_performance_digest,
        updated_at
    `,
    [userId, detectedTimezone || null]
  );

  return result.rows[0];
};


export const updateAdminSettings = async (userId, settings, admin) => {
  const {
    timezone,
    displayLanguage,
    notifyNewListings,
    notifyNewReports,
    weeklyPerformanceDigest,
  } = settings;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query(
      `
        SELECT
          timezone,
          display_language,
          notify_new_listings,
          notify_new_reports,
          weekly_performance_digest
        FROM admin_settings
        WHERE user_id = $1
        FOR UPDATE
      `,
      [userId]
    );

    const previousSettings = existingResult.rows[0] || null;

    const result = await client.query(
      `
        INSERT INTO admin_settings (
          user_id,
          timezone,
          display_language,
          notify_new_listings,
          notify_new_reports,
          weekly_performance_digest
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (user_id)
        DO UPDATE SET
          timezone = EXCLUDED.timezone,
          display_language = EXCLUDED.display_language,
          notify_new_listings = EXCLUDED.notify_new_listings,
          notify_new_reports = EXCLUDED.notify_new_reports,
          weekly_performance_digest = EXCLUDED.weekly_performance_digest,
          updated_at = CURRENT_TIMESTAMP
        RETURNING
          timezone,
          display_language,
          notify_new_listings,
          notify_new_reports,
          weekly_performance_digest,
          updated_at
      `,
      [
        userId,
        timezone,
        displayLanguage,
        notifyNewListings,
        notifyNewReports,
        weeklyPerformanceDigest,
      ]
    );

    const updatedSettings = result.rows[0];

    const changedFields = Object.entries({
      timezone,
      display_language: displayLanguage,
      notify_new_listings: notifyNewListings,
      notify_new_reports: notifyNewReports,
      weekly_performance_digest: weeklyPerformanceDigest,
    })
      .filter(([key, value]) => {
        if (!previousSettings) return true;
        return previousSettings[key] !== value;
      })
      .map(([key]) => key);

    if (changedFields.length > 0) {
      await createAdminActivityLog(
        {
          adminId: admin.id,
          adminName: admin.full_name,
          adminEmail: admin.email,
          adminRole: admin.admin_role_name || admin.role,
          action: 'admin_settings_updated',
          module: 'settings',
          description: `${admin.full_name} updated their administrator settings.`,
          targetId: admin.id,
          targetName: admin.full_name,
          targetEmail: admin.email,
          targetRole: admin.role,
          metadata: {
            changedFields,
          },
        },
        client
      );
    }

    await client.query('COMMIT');

    return updatedSettings;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const updateWorkspaceSettings = async (workspaceName, admin) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query(
      `
        SELECT workspace_name
        FROM workspace_settings
        WHERE id = 1
        FOR UPDATE
      `
    );

    const existingWorkspace = existingResult.rows[0];

    if (!existingWorkspace) {
      await client.query('ROLLBACK');
      return null;
    }

    const result = await client.query(
      `
        UPDATE workspace_settings
        SET
          workspace_name = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
        RETURNING workspace_name, updated_at
      `,
      [workspaceName]
    );

    const updatedWorkspace = result.rows[0];

    if (existingWorkspace.workspace_name !== updatedWorkspace.workspace_name) {
      await createAdminActivityLog(
        {
          adminId: admin.id,
          adminName: admin.full_name,
          adminEmail: admin.email,
          adminRole: admin.admin_role_name || admin.role,
          action: 'workspace_name_updated',
          module: 'settings',
          description: `${admin.full_name} changed the workspace name.`,
          targetName: 'Africa Jobs Gate',
          metadata: {
            previousName: existingWorkspace.workspace_name,
            newName: updatedWorkspace.workspace_name,
          },
        },
        client
      );
    }

    await client.query('COMMIT');

    return updatedWorkspace;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};