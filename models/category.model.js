
import pool from '../config/db.js';
import { createAdminActivityLog } from './adminActivityLog.model.js';

export const getAllCategories = async () => {
  const result = await pool.query(
    'SELECT * FROM categories ORDER BY name ASC'
  );

  return result.rows;
};

export const getAdminCategories = async (
  search,
  status,
  sort,
  page = 1,
  limit = 10
) => {
  const offset = (page - 1) * limit;

  const countResult = await pool.query(
    `
      SELECT COUNT(*)
      FROM categories
      WHERE (
        $1::text IS NULL
        OR name ILIKE '%' || $1 || '%'
        OR slug ILIKE '%' || $1 || '%'
      )
      AND (
        $2::boolean IS NULL
        OR is_active = $2
      )
    `,
    [search, status]
  );

  const sortOrder = sort === 'oldest' ? 'ASC' : 'DESC';

  const result = await pool.query(
    `
      SELECT
        categories.id,
        categories.name,
        categories.slug,
        categories.description,
        categories.is_active,
        categories.created_at,
        categories.updated_at,
        COUNT(opportunities.id)::int AS listings_count

      FROM categories

      LEFT JOIN opportunities
        ON categories.id = opportunities.category_id

      WHERE (
        $1::text IS NULL
        OR categories.name ILIKE '%' || $1 || '%'
        OR categories.slug ILIKE '%' || $1 || '%'
      )
      AND (
        $2::boolean IS NULL
        OR categories.is_active = $2
      )

      GROUP BY categories.id

      ORDER BY categories.created_at ${sortOrder}

      LIMIT $3 OFFSET $4
    `,
    [search, status, limit, offset]
  );

  return {
    categories: result.rows,
    total: Number(countResult.rows[0].count),
  };
};

export const createCategory = async (name, slug, description, admin) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `
        INSERT INTO categories (
          name,
          slug,
          description
        )
        VALUES ($1, $2, $3)
        RETURNING *
      `,
      [name, slug, description]
    );

    const category = result.rows[0];

    await createAdminActivityLog(
      {
        adminId: admin.id,
        adminName: admin.full_name,
        adminEmail: admin.email,
        adminRole: admin.admin_role_name,
        action: 'category_created',
        module: 'categories',
        description: `Created the category "${category.name}".`,
        targetId: category.id,
        targetName: category.name,
        metadata: {
          slug: category.slug,
        },
      },
      client
    );

    await client.query('COMMIT');

    return category;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const updateCategory = async (
  id,
  name,
  slug,
  description,
  admin
) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query(
      `
        SELECT id, name, slug, description
        FROM categories
        WHERE id = $1
        FOR UPDATE
      `,
      [id]
    );

    const existingCategory = existingResult.rows[0];

    if (!existingCategory) {
      await client.query('ROLLBACK');
      return null;
    }

    const result = await client.query(
      `
        UPDATE categories
        SET
          name = $1,
          slug = $2,
          description = $3,
          updated_at = NOW()
        WHERE id = $4
        RETURNING *
      `,
      [name, slug, description, id]
    );

    const category = result.rows[0];

    await createAdminActivityLog(
      {
        adminId: admin.id,
        adminName: admin.full_name,
        adminEmail: admin.email,
        adminRole: admin.admin_role_name,
        action: 'category_updated',
        module: 'categories',
        description: `Updated the category "${existingCategory.name}".`,
        targetId: category.id,
        targetName: category.name,
        metadata: {
          previousValues: {
            name: existingCategory.name,
            slug: existingCategory.slug,
            description: existingCategory.description,
          },
          newValues: {
            name: category.name,
            slug: category.slug,
            description: category.description,
          },
        },
      },
      client
    );

    await client.query('COMMIT');

    return category;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
export const updateCategoryStatus = async (id, isActive, admin) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query(
      `
        SELECT id, name, is_active
        FROM categories
        WHERE id = $1
        FOR UPDATE
      `,
      [id]
    );

    const existingCategory = existingResult.rows[0];

    if (!existingCategory) {
      await client.query('ROLLBACK');
      return null;
    }

    const result = await client.query(
      `
        UPDATE categories
        SET
          is_active = $1,
          updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `,
      [isActive, id]
    );

    const category = result.rows[0];

    if (existingCategory.is_active !== isActive) {
      await createAdminActivityLog(
        {
          adminId: admin.id,
          adminName: admin.full_name,
          adminEmail: admin.email,
          adminRole: admin.admin_role_name,
          action: isActive ? 'category_activated' : 'category_deactivated',
          module: 'categories',
          description: `${isActive ? 'Activated' : 'Deactivated'} the category "${category.name}".`,
          targetId: category.id,
          targetName: category.name,
          metadata: {
            previousStatus: existingCategory.is_active,
            newStatus: isActive,
          },
        },
        client
      );
    }

    await client.query('COMMIT');

    return category;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};