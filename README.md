# Review Tracker PoC

A proof-of-concept system for tracking and analyzing app reviews with AI semantic labeling.

## Features

- **File Upload**: Import CSV/Excel files with review data and AI labels
- **AppFollow Integration**: Fetch AI summaries and aggregated review data
- **Dashboard**: View statistics, charts, and filtered review data
- **PostgreSQL Storage**: Persistent data storage with Docker

## Quick Start

### Prerequisites
- Docker and Docker Compose installed
- AppFollow API key (optional, for AI summary features)

### Setup

1. **Clone the repository**:
```bash
git clone <your-repo-url>
cd prototype-as_gp
```

2. **Configure environment variables**:
```bash
cp .env.example .env
```

3. **Edit `.env` file** with your actual values:
```bash
# Update these values in .env:
DB_PASSWORD=your_secure_password_here
APPFOLLOW_API_KEY=your_appfollow_api_key_here
```

4. **Get your AppFollow API key**:
   - Go to [AppFollow Dashboard](https://appfollow.io/dashboard/api)
   - Generate or copy your API key
   - Paste it in the `.env` file

### Running the Application

1. **Start the application**:
```bash
docker-compose up --build
```

2. **Open your browser** and go to `http://localhost:3000`

### First Time Setup

The application will automatically:
- Initialize the PostgreSQL database
- Create required tables
- Start the web server on port 3000

### Expected File Format

#### CSV/Excel Upload
Your review files should contain these columns (flexible column names):
- `review_id` or `id` - Unique review identifier
- `review_text` or `text` or `content` - Review content
- `rating` - Rating (1-5)
- `review_date` or `date` - Review date
- `ai_label` or `label` or `category` - AI semantic label
- `sentiment` - Sentiment analysis result
- `country` - Country code
- `platform` - Platform (iOS/Android)
- `app_name` or `app` - Application name

#### AppFollow API Integration
To use AppFollow integration:
1. Get your API key from AppFollow dashboard
2. Find your app ID
3. Enter the date range you want to analyze
4. The system will fetch AI summaries and aggregate data

## Project Structure

```
prototype-as_gp/
├── docker-compose.yml    # Docker orchestration
├── Dockerfile           # Node.js app container
├── package.json        # Dependencies
├── app.js             # Main Express server
├── database/
│   └── init.sql       # Database schema
├── models/
│   └── database.js    # Database connection
├── routes/
│   ├── upload.js      # File upload endpoints
│   └── api.js         # API routes
├── public/
│   ├── index.html     # Dashboard UI
│   ├── style.css      # Styles
│   └── app.js         # Frontend JavaScript
└── uploads/           # Temporary file storage
```

## API Endpoints

- `POST /api/upload/file` - Upload CSV/Excel files
- `GET /api/reviews` - Get reviews with filtering
- `GET /api/stats` - Get review statistics
- `GET /api/labels` - Get AI label distribution
- `POST /api/appfollow/summary` - Fetch AppFollow summary
- `GET /api/summaries` - Get stored summaries

## Database Schema

### Reviews Table
- Stores individual review data with AI labels
- Supports deduplication via review_id

### Summaries Table  
- Stores AppFollow AI summaries by date range
- Includes aggregate statistics

## Development

### Environment Variables
Make sure to set up your `.env` file as described in the Setup section above.

### Running in Development Mode
```bash
docker-compose up
```

### Accessing Services
- **Web Application**: `http://localhost:3000`
- **PostgreSQL Database**: `localhost:5432`
- **Database Credentials**: See `.env` file

### Stopping the Application

```bash
docker-compose down
```

To also remove the database volume (⚠️ this will delete all data):
```bash
docker-compose down -v
```

## Troubleshooting

### Common Issues

1. **AppFollow API not working**:
   - Verify your API key is correctly set in `.env`
   - Check that your API key has the required permissions
   - Ensure the app ID and collection name are correct

2. **Database connection issues**:
   - Make sure Docker is running
   - Check that port 5432 is not in use by another service
   - Verify the database password in `.env` matches docker-compose.yml

3. **File upload issues**:
   - Check that your CSV/Excel files match the expected format
   - Ensure file size is reasonable (< 10MB recommended)
   - Verify column names match the expected format

### Security Notes

- **Never commit `.env` files** to version control
- **Keep your AppFollow API key secure** and don't share it
- **Use strong database passwords** in production