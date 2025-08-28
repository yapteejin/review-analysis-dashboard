const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const csv = require('csv-parser');
const fs = require('fs');
const db = require('../models/database');

const router = express.Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = /csv|xlsx|xls/;
        const extname = allowedTypes.test(file.originalname.toLowerCase());
        if (extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only CSV and Excel files are allowed'));
        }
    }
});

router.post('/file', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const filePath = req.file.path;
        const fileExtension = req.file.originalname.split('.').pop().toLowerCase();
        
        let reviews = [];

        if (fileExtension === 'csv') {
            reviews = await parseCSV(filePath);
        } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
            reviews = await parseExcel(filePath);
        }

        const insertedCount = await saveReviews(reviews);

        fs.unlinkSync(filePath);

        res.json({ 
            message: 'File processed successfully', 
            reviewsProcessed: insertedCount 
        });

    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to process file' });
    }
});

async function parseCSV(filePath) {
    return new Promise((resolve, reject) => {
        const reviews = [];
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (row) => {
                reviews.push(processReviewRow(row));
            })
            .on('end', () => {
                resolve(reviews);
            })
            .on('error', reject);
    });
}

async function parseExcel(filePath) {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);
    
    return jsonData.map(row => processReviewRow(row));
}

function processReviewRow(row) {
    return {
        review_id: row.review_id || row.id || generateReviewId(row),
        app_id: row.AppID || row.app_id || null,
        app_name: row.AppName || row.app_name || row.app || null,
        review_text: row.Review || row.review_text || row.text || row.content || null,
        review_title: row.Title || row.title || null,
        translated_review: row['Translated review'] || row.translated_review || null,
        rating: parseInt(row.Rating || row.rating) || null,
        review_date: parseAppFollowDate(row['Submission date'] || row.submission_date || row.review_date || row.date),
        country: row.Country || row.country || null,
        review_language: row['Review Language'] || row.review_language || null,
        platform: row.platform || detectPlatformFromOS(row.OS) || null,
        author: row.Author || row.author || null,
        ai_label: normalizeCommaDelimited(row['Semantic Tags'] || row.semantic_tags || row.ai_label || row.label),
        semantic_categories: normalizeCommaDelimited(row['Semantic Categories'] || row.semantic_categories),
        sentiment: row['Semantic Sentiment'] || row.semantic_sentiment || row.sentiment || null,
        app_version: row.Version || row.version || row.app_version || null,
        version_code: row.VersionCode || row.version_code || null,
        device_name: row['Device Name'] || row.device_name || row.device || null,
        os: row.OS || row.os || null,
        likes: parseInt(row.Likes || row.likes) || 0,
        dislikes: parseInt(row.Dislikes || row.dislikes) || 0,
        permalink: row.Permalink || row.permalink || null
    };
}

function normalizeCommaDelimited(value) {
    if (!value || typeof value !== 'string') return null;
    
    // Split by comma, trim whitespace, filter out empty values, rejoin
    return value
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
        .join(',') || null;
}

function generateReviewId(row) {
    const appId = row.AppID || row.app_id || 'unknown';
    const author = row.Author || row.author || 'anonymous';
    const date = row['Submission date'] || row.submission_date || Date.now();
    return `${appId}_${author}_${new Date(date).getTime()}`.replace(/[^a-zA-Z0-9_]/g, '');
}

function parseAppFollowDate(dateString) {
    if (!dateString) return null;
    
    try {
        const date = new Date(dateString);
        return isNaN(date.getTime()) ? null : date.toISOString();
    } catch (error) {
        console.error('Error parsing date:', dateString);
        return null;
    }
}

function detectPlatformFromOS(osString) {
    if (!osString) return null;
    
    const osLower = osString.toLowerCase();
    if (osLower.includes('ios') || osLower.includes('iphone') || osLower.includes('ipad')) {
        return 'iOS';
    } else if (osLower.includes('android')) {
        return 'Android';
    }
    return osString;
}

async function saveReviews(reviews) {
    let insertedCount = 0;
    
    for (const review of reviews) {
        try {
            const query = `
                INSERT INTO reviews (
                    review_id, app_id, app_name, review_text, review_title, translated_review,
                    rating, review_date, country, review_language, platform, author,
                    ai_label, semantic_categories, sentiment, app_version, version_code,
                    device_name, os, likes, dislikes, permalink
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
                ON CONFLICT (review_id) DO UPDATE SET
                    likes = EXCLUDED.likes,
                    dislikes = EXCLUDED.dislikes,
                    app_version = COALESCE(EXCLUDED.app_version, reviews.app_version),
                    version_code = COALESCE(EXCLUDED.version_code, reviews.version_code),
                    ai_label = COALESCE(EXCLUDED.ai_label, reviews.ai_label),
                    semantic_categories = COALESCE(EXCLUDED.semantic_categories, reviews.semantic_categories),
                    sentiment = COALESCE(EXCLUDED.sentiment, reviews.sentiment)
            `;
            
            const values = [
                review.review_id,
                review.app_id,
                review.app_name,
                review.review_text,
                review.review_title,
                review.translated_review,
                review.rating,
                review.review_date,
                review.country,
                review.review_language,
                review.platform,
                review.author,
                review.ai_label,
                review.semantic_categories,
                review.sentiment,
                review.app_version,
                review.version_code,
                review.device_name,
                review.os,
                review.likes,
                review.dislikes,
                review.permalink
            ];
            
            const result = await db.query(query, values);
            if (result.rowCount > 0) {
                insertedCount++;
            }
        } catch (error) {
            console.error('Error inserting review:', error);
        }
    }
    
    return insertedCount;
}

module.exports = router;