
import {
  getWorkspaceSettings,
  getAdminSettings,
  updateAdminSettings,
  updateWorkspaceSettings,
} from '../models/adminSettings.model.js';

export const fetchAdminSettings = async (req, res) => {
  try {
    let detectedTimezone = req.query.timezone || null;

    // Validate the browser-detected timezone
    if (detectedTimezone) {
      try {
        new Intl.DateTimeFormat('en-US', {
          timeZone: detectedTimezone,
        });
      } catch {
        return res.status(400).json({
          success: false,
          message: 'Invalid timezone provided.',
        });
      }
    }

    const [workspace, administrator] = await Promise.all([
      getWorkspaceSettings(),
      getAdminSettings(req.user.id, detectedTimezone),
    ]);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace settings not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        workspace,
        administrator,
      },
    });
  } catch (error) {
    console.error('Fetch admin settings error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch administrator settings.',
    });
  }
};


export const updateAdministratorSettings = async (req, res) => {
  try {
    const {
      timezone,
      displayLanguage,
      notifyNewListings,
      notifyNewReports,
      weeklyPerformanceDigest,
    } = req.body;

    if (
      typeof timezone !== 'string' ||
      !timezone.trim() ||
      typeof displayLanguage !== 'string' ||
      !displayLanguage.trim() ||
      typeof notifyNewListings !== 'boolean' ||
      typeof notifyNewReports !== 'boolean' ||
      typeof weeklyPerformanceDigest !== 'boolean'
    ) {
      return res.status(400).json({
        success: false,
        message: 'All settings fields must be provided with valid values.',
      });
    }

    try {
      new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
      });
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Invalid timezone provided.',
      });
    }

    const allowedLanguages = ['en'];

    if (!allowedLanguages.includes(displayLanguage)) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported display language.',
      });
    }

   const settings = await updateAdminSettings(
  req.user.id,
  {
    timezone: timezone.trim(),
    displayLanguage: displayLanguage.trim(),
    notifyNewListings,
    notifyNewReports,
    weeklyPerformanceDigest,
  },
  req.user
);

    return res.status(200).json({
      success: true,
      message: 'Administrator settings updated successfully.',
      data: settings,
    });
  } catch (error) {
    console.error('Update administrator settings error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to update administrator settings.',
    });
  }
};


export const updateWorkspaceName = async (req, res) => {
  try {
    const { workspaceName } = req.body;

    if (
      typeof workspaceName !== 'string' ||
      !workspaceName.trim() ||
      workspaceName.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: 'Workspace name must be between 1 and 150 characters.',
      });
    }

   const workspace = await updateWorkspaceSettings(
  workspaceName.trim(),
  req.user
);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace settings not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Workspace name updated successfully.',
      data: workspace,
    });
  } catch (error) {
    console.error('Update workspace name error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to update workspace name.',
    });
  }
};
