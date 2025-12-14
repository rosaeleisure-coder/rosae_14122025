# PowerShell script to run database migration on Windows
# Run this with: .\run-migration.ps1

Write-Host "Running database migration for Real-Time Calendar Sync..." -ForegroundColor Cyan

# Database connection details
$DB_USER = "postgres"
$DB_NAME = "rosae_db"
$DB_HOST = "localhost"
$DB_PORT = "5432"

# Migration file
$MIGRATION_FILE = "server/migrations/001_add_calendar_watch_tables.sql"

Write-Host "Connecting to database: $DB_NAME" -ForegroundColor Yellow

# Run migration using psql
Get-Content $MIGRATION_FILE | psql -U $DB_USER -d $DB_NAME -h $DB_HOST -p $DB_PORT

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ Migration completed successfully!" -ForegroundColor Green
    Write-Host "`nCreated tables:" -ForegroundColor Cyan
    Write-Host "  - calendar_watch_channels" -ForegroundColor White
    Write-Host "  - calendar_sync_logs" -ForegroundColor White
    Write-Host "  - Added google_event_id column to bookings" -ForegroundColor White
    Write-Host "`nYou can now restart your server!" -ForegroundColor Green
} else {
    Write-Host "`n❌ Migration failed with exit code: $LASTEXITCODE" -ForegroundColor Red
    Write-Host "Please check the error messages above." -ForegroundColor Yellow
}

Write-Host "`nPress any key to continue..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
