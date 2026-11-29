import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AlumniSubmission } from '../models/AlumniSubmission.js';
import { sendMail } from '../services/mail/mail.service.js';
import { EMAIL_TYPES } from '../services/mail/mail.config.js';
import logger from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DOCS_MAP = {
    'invite-to-guest': { label: 'Invite to Guest', url: 'https://drive.google.com/file/d/1gIMX3MZAeHqanjj4w6Apu70AVqLOtmft/view?usp=drive_link' },
    'event-brochure': { label: 'Event Brochure', url: 'https://drive.google.com/file/d/1ta7uBvapPA7wWhiOOMh7nGomh-Tg951F/view?usp=drive_link' },
    'donor-letter': { label: 'Donor Letter', url: 'https://drive.google.com/file/d/1OvS4g-HIXaEt_952pY_uVIHCua_FtsxH/view?usp=drive_link' },
    'sponsorship-letter': { label: 'Sponsorship Letter', url: 'https://drive.google.com/file/d/1EUKajdZztr87Kk6aXCiBat3Oc6nkdA4J/view?usp=drive_link' },
    'sponsorship-doc': { label: 'Sponsorship Doc', url: 'https://drive.google.com/file/d/1D2pKZOzDccJh1625PSFXxT0wvv1ISwOP/view?usp=drive_link' },
    'alumni-contribution': { label: 'Alumni Contribution Letter', url: '#' },
};

export const submitAlumniForm = async (req, res) => {
    try {
        const {
            name,
            branch,
            yearOfPassing,
            qualification,
            companyName,
            designation,
            email,
            contactNumber,
            engagementRoles,
            guestDetails,
            judgeDetails,
            speakerDetails,
            donorDetails,
            sponsorDetails
        } = req.body;

        // Basic validation
        if (!name || !branch || !yearOfPassing || !qualification || !companyName || !designation || !email || !contactNumber || !engagementRoles || engagementRoles.length === 0) {
            return res.status(400).json({ success: false, message: 'Missing required base fields' });
        }

        const isPriority = engagementRoles.includes('Donor') || engagementRoles.includes('Sponsor');

        const submission = await AlumniSubmission.create({
            name, branch, yearOfPassing, qualification, companyName, designation, email, contactNumber,
            engagementRoles, guestDetails, judgeDetails, speakerDetails, donorDetails, sponsorDetails,
            priority: isPriority
        });

        // Determine Docs to provide based on selected roles
        const docLinksToProvide = new Set();
        const alumniEmail = email;

        if (engagementRoles.includes('Guest') || engagementRoles.includes('Visitor')) {
            docLinksToProvide.add('invite-to-guest');
            docLinksToProvide.add('event-brochure');
        }
        if (engagementRoles.includes('Judge')) {
            docLinksToProvide.add('invite-to-guest');
            docLinksToProvide.add('event-brochure');
        }
        if (engagementRoles.includes('Speaker')) {
            docLinksToProvide.add('invite-to-guest');
            docLinksToProvide.add('event-brochure');
        }
        if (engagementRoles.includes('Donor')) {
            docLinksToProvide.add('donor-letter');
            docLinksToProvide.add('event-brochure');
            docLinksToProvide.add('alumni-contribution');
        }
        if (engagementRoles.includes('Sponsor')) {
            docLinksToProvide.add('sponsorship-letter');
            docLinksToProvide.add('sponsorship-doc');
            docLinksToProvide.add('event-brochure');
        }

        // Email dispatch mapping
        if (alumniEmail) {
            const documentLinks = Array.from(docLinksToProvide)
                .map(key => DOCS_MAP[key])
                .filter(doc => doc && doc.url && doc.url !== '#');

            // Send Confirmation to Alumni
            sendMail({
                type: EMAIL_TYPES.ALUMNI_CONFIRMATION,
                to: alumniEmail,
                context: {
                    toName: name,
                    rolesArray: engagementRoles,
                    documentLinks
                }
            });

            // Send Alert to Admin if priority
            if (isPriority) {
                sendMail({
                    type: EMAIL_TYPES.ADMIN_NOTIFICATION,
                    to: process.env.ADMIN_EMAIL || 'admin@lakshyaldce.in', // Fallback if undefined
                    context: {
                        alumniName: name,
                        email: alumniEmail,
                        contactNumber: contactNumber,
                        rolesArray: engagementRoles
                    }
                });
            }
        }

        return res.status(201).json({ success: true, message: 'Form submitted successfully', data: submission });

    } catch (error) {
        logger.error(`Error in submitAlumniForm: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Internal server error while saving submission' });
    }
};

export const getAlumniSubmissions = async (req, res) => {
    try {
        const { role } = req.query;
        const query = {};
        if (role) {
            query.engagementRoles = role;
        }
        
        const submissions = await AlumniSubmission.find(query).sort({ submittedAt: -1 });
        return res.json({ success: true, data: submissions });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to fetch submissions' });
    }
};
