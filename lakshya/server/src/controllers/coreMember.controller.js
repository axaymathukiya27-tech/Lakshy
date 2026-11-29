import * as xlsx from 'xlsx';
import {
  getCoreTeam,
  getCoreTeamByTeam,
  replaceCoreTeam,
  updateCoreMember,
  deleteCoreMember,
} from '../services/coreTeam.service.js';

export const importMembers = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an Excel file' });
    }

    let data;
    try {
      const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        return res.status(400).json({ success: false, message: 'Malformed spreadsheet: no sheets found' });
      }
      const sheet = workbook.Sheets[sheetName];
      data = xlsx.utils.sheet_to_json(sheet);
    } catch {
      return res.status(400).json({ success: false, message: 'Malformed spreadsheet file' });
    }

    const membersToInsert = data
      .filter((row) => row['Full Name'] && row['Work Email'])
      .map((row) => {
        // Convert Google Drive "open" link to direct-view link
        const rawImage = row['Your Profile Image'] || '';
        let profileImage = rawImage;
        const driveMatch =
          rawImage.match(/\/d\/([a-zA-Z0-9_-]+)/) || rawImage.match(/id=([a-zA-Z0-9_-]+)/);
        if (driveMatch) {
          profileImage = `https://drive.google.com/uc?export=view&id=${driveMatch[1]}`;
        }

        const email = String(row['Work Email'] || '').trim().toLowerCase();

        return {
          _id: email, // stable ID for update/delete routes
          name: String(row['Full Name'] || '').trim(),
          email,
          team: String(row['Select your team'] || '').trim(),
          profileImage,
          linkedin: row['LinkedIn Profile link'] || '',
          github: row['Github Profile Link'] || '',
          instagram: row['Instagram Profile Link'] || '',
        };
      });

    replaceCoreTeam(membersToInsert);

    res.status(201).json({
      success: true,
      message: `Successfully imported ${membersToInsert.length} members`,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllMembers = async (req, res, next) => {
  try {
    const members = getCoreTeam();
    res.status(200).json({ success: true, count: members.length, data: members });
  } catch (error) {
    next(error);
  }
};

export const getMembersByTeam = async (req, res, next) => {
  try {
    const members = getCoreTeamByTeam(req.params.team);
    res.status(200).json({ success: true, count: members.length, data: members });
  } catch (error) {
    next(error);
  }
};

export const updateMember = async (req, res, next) => {
  try {
    const updated = updateCoreMember(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteMember = async (req, res, next) => {
  try {
    const ok = deleteCoreMember(req.params.id);
    if (!ok) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
