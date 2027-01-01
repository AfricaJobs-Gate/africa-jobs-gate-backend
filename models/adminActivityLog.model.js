
import pool from '../config/db.js';

export const createAdminActivityLog = async ({
  adminId,
  adminName,
  adminEmail,
  adminRole,
  action,
  module,
  description,
  targetId = null,
  targetName,
  targetEmail = null,
  targetRole = null,
  metadata = {},
}, client = pool) => {
  if (
    !adminName ||
    !adminEmail ||
    !adminRole ||
    !action ||
    !module ||
    !description ||
    !targetName
  ) {
    throw new Error('Required activity log information is missing.');
  }

  const result = await client.query(
    `
      INSERT INTO admin_activity_logs (
        admin_id,
        admin_name,
        admin_email,
        admin_role,
        action,
        module,
        description,
        target_id,
        target_name,
        target_email,
        target_role,
        metadata
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12
      )
      RETURNING *
    `,
    [
      adminId,
      adminName,
      adminEmail,
      adminRole,
      action,
      module,
      description,
      targetId,
      targetName,
      targetEmail,
      targetRole,
      JSON.stringify(metadata),
    ]
  );

  return result.rows[0];
};

export const getAdminActivityLogs = async ({
  search = '',
  adminId = '',
  module = '',
  action = '',
  startDate = '',
  endDate = '',
  page = 1,
  limit = 10,
} = {}) => {
  const conditions = [];
  const values = [];

  const addCondition = (condition, value) => {
    values.push(value);
    conditions.push(condition.replace('?', `$${values.length}`));
  };

  if (search.trim()) {
    addCondition(
      `(
        admin_name ILIKE ?
        OR admin_email ILIKE ?
        OR description ILIKE ?
      )`,
      `%${search.trim()}%`
    );

    // The three search fields use the same search value.
    values.push(`%${search.trim()}%`, `%${search.trim()}%`);
    const parameter = values.length - 2;

    conditions[conditions.length - 1] = `(
      admin_name ILIKE $${parameter}
      OR admin_email ILIKE $${parameter + 1}
      OR description ILIKE $${parameter + 2}
    )`;
  }

  if (adminId) {
    addCondition('admin_id = ?', adminId);
  }

  if (module) {
    addCondition('module = ?', module);
  }

  if (action) {
    addCondition('action = ?', action);
  }

  if (startDate) {
    addCondition('created_at >= ?::date', startDate);
  }

  if (endDate) {
    addCondition(
      "created_at < (?::date + INTERVAL '1 day')",
      endDate
    );
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const parsedLimit = Math.min(
    100,
    Math.max(1, Number.parseInt(limit, 10) || 10)
  );

  const offset = (parsedPage - 1) * parsedLimit;

  const countResult = await pool.query(
    `
      SELECT COUNT(*)::INTEGER AS total
      FROM admin_activity_logs
      ${whereClause}
    `,
    values
  );

  const total = countResult.rows[0].total;

  const logsResult = await pool.query(
    `
      SELECT *
      FROM admin_activity_logs
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `,
    [...values, parsedLimit, offset]
  );

  return {
    logs: logsResult.rows,
    total,
    page: parsedPage,
    limit: parsedLimit,
    totalPages: Math.ceil(total / parsedLimit),
  };
};
