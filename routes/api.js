const express = require('express');
const axios = require('axios');
const db = require('../models/database');

const router = express.Router();

router.get('/reviews', async (req, res) => {
    try {
        const { 
            limit = 50, 
            offset = 0, 
            rating, 
            platform, 
            search, 
            app_id, 
            version, 
            country, 
            device, 
            os,
            semantic_category,
            semantic_tag,
            sentiment,
            date_from,
            date_to
        } = req.query;
        
        let query = `
            SELECT * FROM reviews 
            WHERE 1=1
        `;
        let queryParams = [];
        let paramCount = 0;

        if (rating) {
            paramCount++;
            query += ` AND rating = $${paramCount}`;
            queryParams.push(parseInt(rating));
        }

        if (platform) {
            paramCount++;
            query += ` AND platform ILIKE $${paramCount}`;
            queryParams.push(`%${platform}%`);
        }

        if (app_id) {
            paramCount++;
            query += ` AND app_id = $${paramCount}`;
            queryParams.push(app_id);
        }

        if (version) {
            paramCount++;
            query += ` AND app_version = $${paramCount}`;
            queryParams.push(version);
        }

        if (country) {
            paramCount++;
            query += ` AND country = $${paramCount}`;
            queryParams.push(country);
        }

        if (device) {
            paramCount++;
            query += ` AND device_name ILIKE $${paramCount}`;
            queryParams.push(`%${device}%`);
        }

        if (os) {
            paramCount++;
            query += ` AND os ILIKE $${paramCount}`;
            queryParams.push(`%${os}%`);
        }

        if (semantic_category) {
            paramCount++;
            query += ` AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(semantic_categories, ',')) AS cat 
                WHERE TRIM(cat) = $${paramCount}
            )`;
            queryParams.push(semantic_category);
        }

        if (semantic_tag) {
            paramCount++;
            query += ` AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(ai_label, ',')) AS tag 
                WHERE TRIM(tag) = $${paramCount}
            )`;
            queryParams.push(semantic_tag);
        }

        if (sentiment) {
            paramCount++;
            query += ` AND sentiment ILIKE $${paramCount}`;
            queryParams.push(`%${sentiment}%`);
        }

        if (search) {
            paramCount++;
            query += ` AND (review_text ILIKE $${paramCount} OR review_title ILIKE $${paramCount} OR translated_review ILIKE $${paramCount})`;
            queryParams.push(`%${search}%`);
        }

        if (date_from) {
            paramCount++;
            query += ` AND review_date >= $${paramCount}`;
            queryParams.push(date_from);
        }

        if (date_to) {
            paramCount++;
            query += ` AND review_date <= $${paramCount}`;
            queryParams.push(date_to);
        }

        query += ` ORDER BY review_date DESC`;
        
        paramCount++;
        query += ` LIMIT $${paramCount}`;
        queryParams.push(parseInt(limit));
        
        paramCount++;
        query += ` OFFSET $${paramCount}`;
        queryParams.push(parseInt(offset));

        const result = await db.query(query, queryParams);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

router.get('/stats', async (req, res) => {
    try {
        const { date_from, date_to } = req.query;
        
        let dateFilter = '';
        let queryParams = [];
        let paramCount = 0;
        
        if (date_from) {
            paramCount++;
            dateFilter += ` AND review_date >= $${paramCount}`;
            queryParams.push(date_from);
        }
        
        if (date_to) {
            paramCount++;
            dateFilter += ` AND review_date <= $${paramCount}`;
            queryParams.push(date_to);
        }
        
        const totalQuery = `SELECT COUNT(*) as total FROM reviews WHERE 1=1${dateFilter}`;
        const avgRatingQuery = `SELECT AVG(rating) as avg_rating FROM reviews WHERE rating IS NOT NULL${dateFilter}`;
        const ratingDistQuery = `
            SELECT rating, COUNT(*) as count 
            FROM reviews 
            WHERE rating IS NOT NULL${dateFilter}
            GROUP BY rating 
            ORDER BY rating
        `;
        const recentQuery = `
            SELECT COUNT(*) as recent_count 
            FROM reviews 
            WHERE review_date >= NOW() - INTERVAL '30 days'${dateFilter}
        `;

        const [totalResult, avgResult, ratingResult, recentResult] = await Promise.all([
            db.query(totalQuery, queryParams),
            db.query(avgRatingQuery, queryParams),
            db.query(ratingDistQuery, queryParams),
            db.query(recentQuery, queryParams)
        ]);

        res.json({
            totalReviews: parseInt(totalResult.rows[0].total),
            averageRating: parseFloat(avgResult.rows[0].avg_rating || 0).toFixed(2),
            ratingDistribution: ratingResult.rows,
            recentReviews: parseInt(recentResult.rows[0].recent_count)
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

router.get('/labels', async (req, res) => {
    try {
        const { date_from, date_to } = req.query;
        
        let dateFilter = '';
        let queryParams = [];
        let paramCount = 0;
        
        if (date_from) {
            paramCount++;
            dateFilter += ` AND review_date >= $${paramCount}`;
            queryParams.push(date_from);
        }
        
        if (date_to) {
            paramCount++;
            dateFilter += ` AND review_date <= $${paramCount}`;
            queryParams.push(date_to);
        }
        
        const query = `
            SELECT TRIM(unnested_label) as ai_label, COUNT(*) as count 
            FROM (
                SELECT unnest(string_to_array(ai_label, ',')) as unnested_label
                FROM reviews 
                WHERE ai_label IS NOT NULL AND ai_label != ''${dateFilter}
            ) as split_labels
            WHERE TRIM(unnested_label) != ''
            GROUP BY TRIM(unnested_label)
            ORDER BY count DESC
        `;
        
        const result = await db.query(query, queryParams);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching labels:', error);
        res.status(500).json({ error: 'Failed to fetch AI labels' });
    }
});

router.get('/semantic-tags', async (req, res) => {
    try {
        const { date_from, date_to } = req.query;
        
        let dateFilter = '';
        let queryParams = [];
        let paramCount = 0;
        
        if (date_from) {
            paramCount++;
            dateFilter += ` AND review_date >= $${paramCount}`;
            queryParams.push(date_from);
        }
        
        if (date_to) {
            paramCount++;
            dateFilter += ` AND review_date <= $${paramCount}`;
            queryParams.push(date_to);
        }
        
        // Simple approach - get all ai_label values and process in application
        const query = `
            SELECT ai_label 
            FROM reviews 
            WHERE ai_label IS NOT NULL AND ai_label != ''${dateFilter}
        `;
        
        const result = await db.query(query, queryParams);
        const tagCounts = {};
        
        result.rows.forEach(row => {
            if (row.ai_label) {
                const tags = row.ai_label.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
                tags.forEach(tag => {
                    tagCounts[tag] = (tagCounts[tag] || 0) + 1;
                });
            }
        });
        
        const response = Object.entries(tagCounts)
            .map(([semantic_tag, count]) => ({ semantic_tag, count }))
            .sort((a, b) => b.count - a.count);
        
        res.json(response);
    } catch (error) {
        console.error('Error fetching semantic tags:', error);
        res.status(500).json({ error: 'Failed to fetch semantic tags' });
    }
});

router.get('/semantic-categories', async (req, res) => {
    try {
        const { date_from, date_to } = req.query;
        
        let dateFilter = '';
        let queryParams = [];
        let paramCount = 0;
        
        if (date_from) {
            paramCount++;
            dateFilter += ` AND review_date >= $${paramCount}`;
            queryParams.push(date_from);
        }
        
        if (date_to) {
            paramCount++;
            dateFilter += ` AND review_date <= $${paramCount}`;
            queryParams.push(date_to);
        }
        
        // Simple approach - get all semantic_categories values and process in application
        const query = `
            SELECT semantic_categories 
            FROM reviews 
            WHERE semantic_categories IS NOT NULL AND semantic_categories != ''${dateFilter}
        `;
        
        const result = await db.query(query, queryParams);
        const categoryCounts = {};
        
        result.rows.forEach(row => {
            if (row.semantic_categories) {
                const categories = row.semantic_categories.split(',').map(cat => cat.trim()).filter(cat => cat.length > 0);
                categories.forEach(category => {
                    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
                });
            }
        });
        
        const response = Object.entries(categoryCounts)
            .map(([semantic_categories, count]) => ({ semantic_categories, count }))
            .sort((a, b) => b.count - a.count);
        
        res.json(response);
    } catch (error) {
        console.error('Error fetching semantic categories:', error);
        res.status(500).json({ error: 'Failed to fetch semantic categories' });
    }
});

router.get('/apps', async (req, res) => {
    try {
        const query = `
            SELECT app_id, app_name, COUNT(*) as review_count, AVG(rating) as avg_rating
            FROM reviews 
            WHERE app_id IS NOT NULL 
            GROUP BY app_id, app_name 
            ORDER BY review_count DESC
        `;
        
        const result = await db.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching apps:', error);
        res.status(500).json({ error: 'Failed to fetch apps' });
    }
});

router.get('/versions', async (req, res) => {
    try {
        const { app_id } = req.query;
        let query = `
            SELECT app_version, COUNT(*) as review_count, AVG(rating) as avg_rating
            FROM reviews 
            WHERE app_version IS NOT NULL
        `;
        let queryParams = [];

        if (app_id) {
            query += ` AND app_id = $1`;
            queryParams.push(app_id);
        }

        query += ` GROUP BY app_version ORDER BY review_count DESC`;
        
        const result = await db.query(query, queryParams);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching versions:', error);
        res.status(500).json({ error: 'Failed to fetch versions' });
    }
});

router.get('/devices', async (req, res) => {
    try {
        const { date_from, date_to } = req.query;
        
        let dateFilter = '';
        let queryParams = [];
        let paramCount = 0;
        
        if (date_from) {
            paramCount++;
            dateFilter += ` AND review_date >= $${paramCount}`;
            queryParams.push(date_from);
        }
        
        if (date_to) {
            paramCount++;
            dateFilter += ` AND review_date <= $${paramCount}`;
            queryParams.push(date_to);
        }
        
        const query = `
            SELECT device_name, os, COUNT(*) as count, AVG(rating) as avg_rating
            FROM reviews 
            WHERE device_name IS NOT NULL${dateFilter}
            GROUP BY device_name, os 
            ORDER BY count DESC
            LIMIT 20
        `;
        
        const result = await db.query(query, queryParams);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching devices:', error);
        res.status(500).json({ error: 'Failed to fetch device data' });
    }
});

router.get('/sentiments', async (req, res) => {
    try {
        const { date_from, date_to } = req.query;
        
        let dateFilter = '';
        let queryParams = [];
        let paramCount = 0;
        
        if (date_from) {
            paramCount++;
            dateFilter += ` AND review_date >= $${paramCount}`;
            queryParams.push(date_from);
        }
        
        if (date_to) {
            paramCount++;
            dateFilter += ` AND review_date <= $${paramCount}`;
            queryParams.push(date_to);
        }
        
        const query = `
            SELECT sentiment, COUNT(*) as count 
            FROM reviews 
            WHERE sentiment IS NOT NULL AND sentiment != ''${dateFilter}
            GROUP BY sentiment 
            ORDER BY count DESC
        `;
        
        const result = await db.query(query, queryParams);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching sentiments:', error);
        res.status(500).json({ error: 'Failed to fetch sentiment data' });
    }
});

router.post('/appfollow/summary', async (req, res) => {
    try {
        const { from, to, ext_id, collection_name, store, countries } = req.body;
        const apiKey = process.env.APPFOLLOW_API_KEY;
        
        if (!apiKey) {
            return res.status(500).json({ error: 'AppFollow API key not configured' });
        }
        
        if (!ext_id || !collection_name || !store || !from || !to) {
            return res.status(400).json({ error: 'External ID, Collection Name, Store, From Date, and To Date are required' });
        }

        let summaryData;
        try {
            summaryData = await fetchAppFollowSummary(apiKey, { from, to, ext_id, collection_name, store, countries });
        } catch (appFollowError) {
            console.log('AppFollow API failed, creating summary with local data only:', appFollowError.message);
            
            // Extract specific error information for user feedback
            let userErrorMessage = 'AppFollow API error';
            if (appFollowError.message.includes('401')) {
                userErrorMessage = 'Authentication failed - API key may be invalid or expired';
            } else if (appFollowError.message.includes('403')) {
                userErrorMessage = 'Access forbidden - API key lacks required permissions for AI summaries';
            } else if (appFollowError.message.includes('404')) {
                userErrorMessage = 'Resource not found - check app ID and collection name';
            } else if (appFollowError.message.includes('429')) {
                userErrorMessage = 'Rate limit exceeded - please try again later';
            } else if (appFollowError.message.includes('500')) {
                userErrorMessage = 'AppFollow server error - please try again later';
            } else if (appFollowError.message.includes('timeout') || appFollowError.message.includes('network')) {
                userErrorMessage = 'Network timeout - check your connection and try again';
            }
            
            summaryData = {
                totalReviews: 0,
                averageRating: 0,
                aiSummary: `AI summary not available - ${userErrorMessage}. Summary created from local data only.`,
                apiError: appFollowError.message
            };
        }
        
        // If AppFollow didn't provide stats, calculate from local database
        let totalReviews = summaryData.totalReviews;
        let averageRating = summaryData.averageRating;
        
        // Always calculate stats from local database to ensure accuracy
        const statsQuery = `
            SELECT 
                COUNT(*) as total_reviews,
                ROUND(AVG(rating), 2) as average_rating
            FROM reviews 
            WHERE review_date >= $1 AND review_date <= $2
        `;
        const statsResult = await db.query(statsQuery, [from, to]);
        const stats = statsResult.rows[0];
        
        // Use AppFollow values if available, otherwise use local database values
        totalReviews = totalReviews || parseInt(stats.total_reviews) || 0;
        averageRating = averageRating || parseFloat(stats.average_rating) || 0;
        
        const insertQuery = `
            INSERT INTO summaries (date_range_start, date_range_end, total_reviews, average_rating, ai_summary)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `;
        
        const result = await db.query(insertQuery, [
            from,
            to,
            totalReviews,
            averageRating,
            summaryData.aiSummary || 'No summary available'
        ]);
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching AppFollow summary:', error);
        res.status(500).json({ error: 'Failed to fetch AppFollow summary' });
    }
});

router.get('/summaries', async (req, res) => {
    try {
        const query = `
            SELECT * FROM summaries 
            ORDER BY date_range_start DESC 
            LIMIT 1
        `;
        
        const result = await db.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching summaries:', error);
        res.status(500).json({ error: 'Failed to fetch summaries' });
    }
});

async function fetchAppFollowSummary(apiKey, params) {
    const headers = {
        'X-AppFollow-API-Token': apiKey,
        'accept': 'application/json'
    };

    const queryParams = {
        from: params.from,
        to: params.to,
        ext_id: params.ext_id,
        collection_name: params.collection_name,
        store: params.store
    };

    if (params.countries) {
        queryParams.countries = params.countries;
    }

    try {
        const response = await axios.get('https://api.appfollow.io/api/v2/reviews/ai_summary', {
            headers,
            params: queryParams
        });

        // The response structure may vary, so we'll handle different possible formats
        const data = response.data;
        
        // Try to extract stats from various possible locations in the response
        let totalReviews = data.total_reviews || data.totalReviews || data.reviews_count || 
                          data.stats?.total_reviews || data.statistics?.total_reviews || 
                          (data.data && data.data.total_reviews) || 0;
        
        let averageRating = data.average_rating || data.averageRating || data.avg_rating ||
                           data.stats?.average_rating || data.statistics?.average_rating ||
                           (data.data && data.data.average_rating) || 0;
        
        // Handle AppFollow's actual response format
        let aiSummary = 'No summary available';
        if (data.summary && Array.isArray(data.summary)) {
            // AppFollow returns summary as array of strings
            aiSummary = data.summary.join('\n\n');
        } else if (data.ai_summary) {
            aiSummary = data.ai_summary;
        } else if (data.summary && typeof data.summary === 'string') {
            aiSummary = data.summary;
        } else if (data.text || data.content || data.result) {
            aiSummary = data.text || data.content || data.result;
        }
        

        return {
            totalReviews: parseInt(totalReviews) || 0,
            averageRating: parseFloat(averageRating) || 0,
            aiSummary: aiSummary
        };
    } catch (error) {
        console.error('AppFollow API error:', error.response?.data || error.message);
        throw new Error(`Failed to fetch data from AppFollow API: ${error.response?.data?.message || error.message}`);
    }
}

module.exports = router;