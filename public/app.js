let ratingChart = null;
let labelsChart = null;
let categoriesChart = null;
let deviceChart = null;
let currentAppId = '';
let currentPage = 1;
const reviewsPerPage = 5;
let dateFromFilter = '';
let dateToFilter = '';

document.addEventListener('DOMContentLoaded', function() {
    loadApps();
    loadStats();
    loadReviews();
    loadSummaries();
    loadSemanticFilters();
});

async function loadApps() {
    try {
        const response = await fetch('/api/apps');
        const apps = await response.json();
        
        const appSelector = document.getElementById('appSelector');
        appSelector.innerHTML = '<option value="">All Apps</option>';
        
        apps.forEach(app => {
            const option = document.createElement('option');
            option.value = app.app_id;
            option.textContent = `${app.app_name} (${app.review_count} reviews)`;
            appSelector.appendChild(option);
        });

        document.getElementById('totalApps').textContent = apps.length;
        
        appSelector.addEventListener('change', function() {
            currentAppId = this.value;
            loadReviews();
            loadVersions();
            loadStats();
            loadLabelsChart();
            loadCategoriesChart();
            loadDeviceChart();
            loadSemanticFilters(); // Refresh filters when app changes
        });
        
    } catch (error) {
        console.error('Error loading apps:', error);
    }
}

async function loadVersions() {
    try {
        const url = currentAppId ? `/api/versions?app_id=${currentAppId}` : '/api/versions';
        const response = await fetch(url);
        const versions = await response.json();
        
        const versionFilter = document.getElementById('versionFilter');
        versionFilter.innerHTML = '<option value="">All Versions</option>';
        
        versions.forEach(version => {
            const option = document.createElement('option');
            option.value = version.app_version;
            option.textContent = `${version.app_version} (${version.review_count} reviews)`;
            versionFilter.appendChild(option);
        });
        
    } catch (error) {
        console.error('Error loading versions:', error);
    }
}

async function loadStats() {
    try {
        let url = '/api/stats';
        if (dateFromFilter || dateToFilter) {
            const params = new URLSearchParams();
            if (dateFromFilter) params.append('date_from', dateFromFilter);
            if (dateToFilter) params.append('date_to', dateToFilter);
            url += '?' + params.toString();
        }
        
        const response = await fetch(url);
        const stats = await response.json();
        
        document.getElementById('totalReviews').textContent = stats.totalReviews;
        document.getElementById('averageRating').textContent = stats.averageRating;
        document.getElementById('recentReviews').textContent = stats.recentReviews;
        
        updateRatingChart(stats.ratingDistribution);
        loadLabelsChart();
        loadCategoriesChart();
        loadDeviceChart();
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadReviews(page = 1) {
    const rating = document.getElementById('ratingFilter').value;
    const search = document.getElementById('searchFilter').value;
    const version = document.getElementById('versionFilter').value;
    const platform = document.getElementById('platformFilter').value;
    const country = document.getElementById('countryFilter').value;
    const semanticTag = document.getElementById('semanticTagsFilter').value;
    const semanticCategory = document.getElementById('semanticCategoriesFilter').value;
    const sentiment = document.getElementById('semanticSentimentFilter').value;
    
    const offset = (page - 1) * reviewsPerPage;
    let url = `/api/reviews?limit=${reviewsPerPage}&offset=${offset}`;
    if (rating) url += `&rating=${rating}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (currentAppId) url += `&app_id=${currentAppId}`;
    if (version) url += `&version=${version}`;
    if (platform) url += `&platform=${platform}`;
    if (country) url += `&country=${country}`;
    if (semanticTag) url += `&semantic_tag=${encodeURIComponent(semanticTag)}`;
    if (semanticCategory) url += `&semantic_category=${encodeURIComponent(semanticCategory)}`;
    if (sentiment) url += `&sentiment=${encodeURIComponent(sentiment)}`;
    if (dateFromFilter) url += `&date_from=${dateFromFilter}`;
    if (dateToFilter) url += `&date_to=${dateToFilter}`;
    
    try {
        // Get total count for pagination
        const countUrl = url.replace(`limit=${reviewsPerPage}&offset=${offset}`, 'limit=1');
        const countResponse = await fetch(countUrl.replace('limit=1', 'limit=999999'));
        const allReviews = await countResponse.json();
        const totalReviews = allReviews.length;
        
        // Get paginated results
        const response = await fetch(url);
        const reviews = await response.json();
        
        currentPage = page;
        displayReviews(reviews);
        createPagination(totalReviews, page);
    } catch (error) {
        console.error('Error loading reviews:', error);
    }
}

async function loadLabelsChart() {
    try {
        let url = '/api/labels';
        if (dateFromFilter || dateToFilter) {
            const params = new URLSearchParams();
            if (dateFromFilter) params.append('date_from', dateFromFilter);
            if (dateToFilter) params.append('date_to', dateToFilter);
            url += '?' + params.toString();
        }
        
        const response = await fetch(url);
        const labels = await response.json();
        
        updateLabelsChart(labels);
    } catch (error) {
        console.error('Error loading labels:', error);
    }
}

async function loadCategoriesChart() {
    try {
        let url = '/api/semantic-categories';
        if (dateFromFilter || dateToFilter) {
            const params = new URLSearchParams();
            if (dateFromFilter) params.append('date_from', dateFromFilter);
            if (dateToFilter) params.append('date_to', dateToFilter);
            url += '?' + params.toString();
        }
        
        const response = await fetch(url);
        const categories = await response.json();
        
        updateCategoriesChart(categories);
    } catch (error) {
        console.error('Error loading semantic categories:', error);
    }
}

async function loadDeviceChart() {
    try {
        let url = '/api/devices';
        if (dateFromFilter || dateToFilter) {
            const params = new URLSearchParams();
            if (dateFromFilter) params.append('date_from', dateFromFilter);
            if (dateToFilter) params.append('date_to', dateToFilter);
            url += '?' + params.toString();
        }
        
        const response = await fetch(url);
        const devices = await response.json();
        
        updateDeviceChart(devices);
    } catch (error) {
        console.error('Error loading device data:', error);
    }
}

async function loadSemanticFilters() {
    try {
        // Build URL with date filters if present
        let tagsUrl = '/api/semantic-tags';
        let categoriesUrl = '/api/semantic-categories';
        let sentimentsUrl = '/api/sentiments';
        
        if (dateFromFilter || dateToFilter) {
            const params = new URLSearchParams();
            if (dateFromFilter) params.append('date_from', dateFromFilter);
            if (dateToFilter) params.append('date_to', dateToFilter);
            const queryString = '?' + params.toString();
            tagsUrl += queryString;
            categoriesUrl += queryString;
            sentimentsUrl += queryString;
        }
        
        // Load semantic tags
        const tagsResponse = await fetch(tagsUrl);
        const tags = await tagsResponse.json();
        
        const tagsFilter = document.getElementById('semanticTagsFilter');
        const currentTagValue = tagsFilter.value; // Preserve selection
        tagsFilter.innerHTML = '<option value="">All Semantic Tags</option>';
        
        tags.forEach(tag => {
            const option = document.createElement('option');
            option.value = tag.semantic_tag;
            option.textContent = `${tag.semantic_tag} (${tag.count})`;
            if (tag.semantic_tag === currentTagValue) {
                option.selected = true;
            }
            tagsFilter.appendChild(option);
        });

        // Load semantic categories
        const categoriesResponse = await fetch(categoriesUrl);
        const categories = await categoriesResponse.json();
        
        const categoriesFilter = document.getElementById('semanticCategoriesFilter');
        const currentCategoryValue = categoriesFilter.value; // Preserve selection
        categoriesFilter.innerHTML = '<option value="">All Semantic Categories</option>';
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.semantic_categories;
            option.textContent = `${category.semantic_categories} (${category.count})`;
            if (category.semantic_categories === currentCategoryValue) {
                option.selected = true;
            }
            categoriesFilter.appendChild(option);
        });

        // Load sentiments with standard options
        const sentimentFilter = document.getElementById('semanticSentimentFilter');
        const currentSentimentValue = sentimentFilter.value; // Preserve selection
        sentimentFilter.innerHTML = '<option value="">All Sentiments</option>';
        
        // Add standard sentiment options first
        const standardSentiments = ['positive', 'negative', 'neutral'];
        const sentimentCounts = {};
        
        // Get actual sentiment data
        const sentimentsResponse = await fetch(sentimentsUrl);
        const sentiments = await sentimentsResponse.json();
        
        // Build counts map
        sentiments.forEach(sentiment => {
            sentimentCounts[sentiment.sentiment.toLowerCase()] = sentiment.count;
        });
        
        // Add standard sentiments first
        standardSentiments.forEach(sentiment => {
            const option = document.createElement('option');
            option.value = sentiment;
            const count = sentimentCounts[sentiment] || 0;
            option.textContent = `${sentiment.charAt(0).toUpperCase() + sentiment.slice(1)} (${count})`;
            if (sentiment === currentSentimentValue) {
                option.selected = true;
            }
            sentimentFilter.appendChild(option);
        });
        
        // Add any additional non-standard sentiments
        sentiments.forEach(sentiment => {
            const sentimentLower = sentiment.sentiment.toLowerCase();
            if (!standardSentiments.includes(sentimentLower)) {
                const option = document.createElement('option');
                option.value = sentiment.sentiment;
                option.textContent = `${sentiment.sentiment} (${sentiment.count})`;
                if (sentiment.sentiment === currentSentimentValue) {
                    option.selected = true;
                }
                sentimentFilter.appendChild(option);
            }
        });

    } catch (error) {
        console.error('Error loading semantic filters:', error);
    }
}

async function loadSummaries() {
    try {
        const response = await fetch('/api/summaries');
        const summaries = await response.json();
        
        const summariesList = document.getElementById('summariesList');
        summariesList.innerHTML = '';
        
        if (summaries.length > 0) {
            const summaryElement = createSummaryElement(summaries[0]);
            summariesList.appendChild(summaryElement);
        } else {
            summariesList.innerHTML = '<div class="no-summaries">No AI summary available yet. Use the AppFollow AI Summary feature above to generate one.</div>';
        }
    } catch (error) {
        console.error('Error loading summaries:', error);
        const summariesList = document.getElementById('summariesList');
        summariesList.innerHTML = '<div class="no-summaries">Error loading summary.</div>';
    }
}

async function uploadFile() {
    const fileInput = document.getElementById('fileInput');
    const uploadBtn = document.getElementById('uploadBtn');
    const status = document.getElementById('uploadStatus');
    
    if (!fileInput.files[0]) {
        showStatus(status, 'Please select a file', 'error');
        return;
    }
    
    const formData = new FormData();
    formData.append('file', fileInput.files[0]);
    
    uploadBtn.disabled = true;
    showStatus(status, 'Uploading and processing file...', 'loading');
    
    try {
        const response = await fetch('/api/upload/file', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showStatus(status, `Success! Processed ${result.reviewsProcessed} reviews`, 'success');
            fileInput.value = '';
            
            // Refresh all data after upload
            loadStats();
            loadReviews();
            loadApps();
            loadVersions();
            loadSemanticFilters(); // Refresh filter options
        } else {
            showStatus(status, result.error || 'Upload failed', 'error');
        }
    } catch (error) {
        showStatus(status, 'Upload failed: ' + error.message, 'error');
    } finally {
        uploadBtn.disabled = false;
    }
}

async function fetchAppFollowData() {
    const fromDate = document.getElementById('fromDate').value;
    const toDate = document.getElementById('toDate').value;
    const status = document.getElementById('appfollowStatus');
    
    if (!fromDate || !toDate) {
        showStatus(status, 'Please select both From Date and To Date', 'error');
        return;
    }
    
    showStatus(status, 'Fetching AI summary from AppFollow...', 'loading');
    
    try {
        // Default values for Maybank2u Malaysia App Store
        const requestBody = {
            ext_id: '1481028763',
            collection_name: 'my-first-workspace',
            store: 'as',
            countries: 'my',
            from: fromDate,
            to: toDate
        };
        
        const response = await fetch('/api/appfollow/summary', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showStatus(status, 'AppFollow data fetched successfully!', 'success');
            loadSummaries();
            
            // Refresh all data after AppFollow import
            loadStats();
            loadReviews();
            loadApps();
            loadSemanticFilters();
        } else {
            showStatus(status, result.error || 'Failed to fetch AppFollow data', 'error');
        }
    } catch (error) {
        showStatus(status, 'Error: ' + error.message, 'error');
    }
}

function createReviewElement(review) {
    const div = document.createElement('div');
    div.className = 'review-item';
    
    const stars = '★'.repeat(review.rating || 0) + '☆'.repeat(5 - (review.rating || 0));
    const date = review.review_date ? new Date(review.review_date).toLocaleDateString() : 'N/A';
    
    let content = `
        <div class="review-header">
            <div class="review-rating">${stars} (${review.rating || 'N/A'})</div>
            <div class="review-date">${date}</div>
        </div>
    `;

    if (review.review_title) {
        content += `<div class="review-title">${review.review_title}</div>`;
    }

    content += `<div class="review-text">${review.review_text || 'No review text'}</div>`;

    if (review.translated_review && review.translated_review !== review.review_text) {
        content += `<div class="translated-text">Translated: ${review.translated_review}</div>`;
    }

    content += `<div class="review-meta">
        <span>Platform: ${review.platform || 'N/A'}</span>
        <span>Country: ${review.country || 'N/A'}</span>
        <span>Author: ${review.author || 'Anonymous'}</span>
        ${review.app_version ? `<span class="version-badge">v${review.app_version}</span>` : ''}
        ${review.device_name ? `<span>Device: ${review.device_name}</span>` : ''}
        ${review.os ? `<span>OS: ${review.os}</span>` : ''}
    </div>`;

    if (review.ai_label || review.semantic_categories || review.sentiment) {
        content += `<div class="review-meta">
            ${review.ai_label ? `<span class="review-label">${review.ai_label}</span>` : ''}
            ${review.semantic_categories ? `<span class="review-label" style="background: #27ae60;">${review.semantic_categories}</span>` : ''}
            ${review.sentiment ? `<span>Sentiment: ${review.sentiment}</span>` : ''}
        </div>`;
    }

    if (review.likes > 0 || review.dislikes > 0) {
        content += `<div class="engagement-metrics">
            <span class="likes">👍 ${review.likes}</span>
            <span class="dislikes">👎 ${review.dislikes}</span>
        </div>`;
    }

    div.innerHTML = content;
    return div;
}

function createSummaryElement(summary) {
    const div = document.createElement('div');
    div.className = 'summary-item';
    
    const startDate = new Date(summary.date_range_start).toLocaleDateString();
    const endDate = new Date(summary.date_range_end).toLocaleDateString();
    
    // Format AI summary for better readability
    let formattedSummary = summary.ai_summary;
    try {
        // Check if it's a JSON array format
        if (formattedSummary.startsWith('[') || formattedSummary.startsWith('{')) {
            const parsed = JSON.parse(formattedSummary);
            if (Array.isArray(parsed)) {
                formattedSummary = parsed.map(item => `<div class="summary-point">• ${item}</div>`).join('');
            } else {
                // Handle other JSON formats
                formattedSummary = `<div class="summary-point">${parsed}</div>`;
            }
        } else {
            // Split by common delimiters and format as bullet points
            const points = formattedSummary
                .split(/\n\n|\n-|\. -/)
                .filter(point => point.trim().length > 0)
                .map(point => point.trim().replace(/^-\s*/, ''));
                
            if (points.length > 1) {
                formattedSummary = points.map(point => `<div class="summary-point">• ${point}</div>`).join('');
            } else {
                formattedSummary = `<div class="summary-point">${formattedSummary}</div>`;
            }
        }
    } catch (e) {
        // If parsing fails, format as plain text with bullet points
        const points = formattedSummary
            .split(/\n\n|\n-|\. -/)
            .filter(point => point.trim().length > 0)
            .map(point => point.trim().replace(/^-\s*/, ''));
            
        if (points.length > 1) {
            formattedSummary = points.map(point => `<div class="summary-point">• ${point}</div>`).join('');
        } else {
            formattedSummary = `<div class="summary-point">${formattedSummary}</div>`;
        }
    }
    
    div.innerHTML = `
        <div class="summary-header">
            <div class="summary-date-range">${startDate} - ${endDate}</div>
            <div class="summary-badge">AI Summary</div>
        </div>
        <div class="summary-stats">
            <div class="stat-item">
                <span class="stat-label">Total Reviews</span>
                <span class="stat-value">${summary.total_reviews || 0}</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Avg Rating</span>
                <span class="stat-value">${summary.average_rating || '0.0'}</span>
            </div>
        </div>
        <div class="summary-content">
            <h4>Key Insights:</h4>
            <div class="summary-text">${formattedSummary}</div>
        </div>
    `;
    
    return div;
}

function updateRatingChart(ratingData) {
    const ctx = document.getElementById('ratingChart').getContext('2d');
    
    if (ratingChart) {
        ratingChart.destroy();
    }
    
    const labels = ratingData.map(item => `${item.rating} Star${item.rating !== 1 ? 's' : ''}`);
    const data = ratingData.map(item => parseInt(item.count));
    
    ratingChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Number of Reviews',
                data: data,
                backgroundColor: [
                    '#e74c3c',
                    '#f39c12',
                    '#f1c40f',
                    '#2ecc71',
                    '#27ae60'
                ]
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

function updateLabelsChart(labelsData) {
    const ctx = document.getElementById('labelsChart').getContext('2d');
    
    if (labelsChart) {
        labelsChart.destroy();
    }
    
    if (!labelsData.length) {
        ctx.font = '16px Arial';
        ctx.fillStyle = '#666';
        ctx.textAlign = 'center';
        ctx.fillText('No AI labels data available', ctx.canvas.width / 2, ctx.canvas.height / 2);
        return;
    }
    
    const labels = labelsData.slice(0, 8).map(item => item.ai_label);
    const data = labelsData.slice(0, 8).map(item => parseInt(item.count));
    
    labelsChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#3498db',
                    '#e74c3c',
                    '#2ecc71',
                    '#f39c12',
                    '#9b59b6',
                    '#1abc9c',
                    '#34495e',
                    '#95a5a6'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 12,
                        font: {
                            size: 11
                        }
                    }
                }
            }
        }
    });
}

function updateCategoriesChart(categoriesData) {
    const ctx = document.getElementById('categoriesChart').getContext('2d');
    
    if (categoriesChart) {
        categoriesChart.destroy();
    }
    
    if (!categoriesData.length) {
        ctx.font = '16px Arial';
        ctx.fillStyle = '#666';
        ctx.textAlign = 'center';
        ctx.fillText('No semantic categories data available', ctx.canvas.width / 2, ctx.canvas.height / 2);
        return;
    }
    
    const labels = categoriesData.slice(0, 6).map(item => item.semantic_categories);
    const data = categoriesData.slice(0, 6).map(item => parseInt(item.count));
    
    categoriesChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Reviews',
                data: data,
                backgroundColor: '#27ae60',
                borderColor: '#2c3e50',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

function updateDeviceChart(deviceData) {
    const ctx = document.getElementById('deviceChart').getContext('2d');
    
    if (deviceChart) {
        deviceChart.destroy();
    }
    
    if (!deviceData.length) {
        ctx.font = '16px Arial';
        ctx.fillStyle = '#666';
        ctx.textAlign = 'center';
        ctx.fillText('No device data available', ctx.canvas.width / 2, ctx.canvas.height / 2);
        return;
    }
    
    const labels = deviceData.slice(0, 10).map(item => `${item.device_name} (${item.os})`);
    const data = deviceData.slice(0, 10).map(item => parseInt(item.count));
    const avgRatings = deviceData.slice(0, 10).map(item => parseFloat(item.avg_rating || 0));
    
    deviceChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Review Count',
                data: data,
                backgroundColor: '#3498db',
                borderColor: '#2c3e50',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

function showStatus(element, message, type) {
    element.innerHTML = `<div class="status ${type}">${message}</div>`;
}

document.getElementById('ratingFilter').addEventListener('change', () => loadReviews(1));
document.getElementById('versionFilter').addEventListener('change', () => loadReviews(1));
document.getElementById('platformFilter').addEventListener('change', () => loadReviews(1));
document.getElementById('countryFilter').addEventListener('change', () => loadReviews(1));
document.getElementById('semanticTagsFilter').addEventListener('change', () => loadReviews(1));
document.getElementById('semanticCategoriesFilter').addEventListener('change', () => loadReviews(1));
document.getElementById('semanticSentimentFilter').addEventListener('change', () => loadReviews(1));
document.getElementById('searchFilter').addEventListener('input', debounce(() => loadReviews(1), 500));

function displayReviews(reviews) {
    const reviewsList = document.getElementById('reviewsList');
    reviewsList.innerHTML = '';
    
    if (reviews.length === 0) {
        reviewsList.innerHTML = '<div class="no-reviews">No reviews found matching your criteria.</div>';
        return;
    }
    
    reviews.forEach(review => {
        const reviewElement = createReviewElement(review);
        reviewsList.appendChild(reviewElement);
    });
}

function createPagination(totalReviews, currentPage) {
    const pagination = document.getElementById('reviewsPagination');
    const totalPages = Math.ceil(totalReviews / reviewsPerPage);
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '<div class="pagination-controls">';
    
    // Previous button
    if (currentPage > 1) {
        paginationHTML += `<button onclick="loadReviews(${currentPage - 1})" class="page-btn">← Previous</button>`;
    }
    
    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    if (startPage > 1) {
        paginationHTML += `<button onclick="loadReviews(1)" class="page-btn">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span class="page-ellipsis">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        const activeClass = i === currentPage ? 'active' : '';
        paginationHTML += `<button onclick="loadReviews(${i})" class="page-btn ${activeClass}">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span class="page-ellipsis">...</span>`;
        }
        paginationHTML += `<button onclick="loadReviews(${totalPages})" class="page-btn">${totalPages}</button>`;
    }
    
    // Next button
    if (currentPage < totalPages) {
        paginationHTML += `<button onclick="loadReviews(${currentPage + 1})" class="page-btn">Next →</button>`;
    }
    
    paginationHTML += '</div>';
    paginationHTML += `<div class="pagination-info">Showing ${((currentPage - 1) * reviewsPerPage) + 1}-${Math.min(currentPage * reviewsPerPage, totalReviews)} of ${totalReviews} reviews</div>`;
    
    pagination.innerHTML = paginationHTML;
}

function toggleSection(sectionId) {
    const section = document.getElementById(sectionId);
    const toggleIcon = section.previousElementSibling.querySelector('.toggle-icon');
    
    if (section.style.display === 'none') {
        section.style.display = 'block';
        toggleIcon.innerHTML = '▼';
    } else {
        section.style.display = 'none';
        toggleIcon.innerHTML = '►';
    }
}

function applyDateFilter() {
    dateFromFilter = document.getElementById('dateFromFilter').value;
    dateToFilter = document.getElementById('dateToFilter').value;
    
    // Refresh all data with new date filter
    loadStats();
    loadReviews(1);
    loadSemanticFilters();
    loadLabelsChart();
    loadCategoriesChart();
    loadDeviceChart();
    loadVersions();
}

function clearDateFilter() {
    dateFromFilter = '';
    dateToFilter = '';
    document.getElementById('dateFromFilter').value = '';
    document.getElementById('dateToFilter').value = '';
    
    // Refresh all data without date filter
    loadStats();
    loadReviews(1);
    loadSemanticFilters();
    loadLabelsChart();
    loadCategoriesChart();
    loadDeviceChart();
    loadVersions();
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}