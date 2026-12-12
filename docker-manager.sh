#!/bin/bash

# Metadata Editor Docker Management Script
# Uses the modern Docker Compose CLI: docker compose (space-separated)

# Always run from the directory containing this script (where docker-compose.yml lives)
cd "$(dirname "$0")" || exit 1

# Ensure the Docker Compose plugin is available
if ! docker compose version >/dev/null 2>&1; then
    echo "[ERROR] Docker Compose is not available. Install Docker and try again." >&2
    exit 1
fi

case "$1" in
  "start")
    echo "🚀 Starting Metadata Editor full stack..."
    docker compose up -d
    echo "✅ Services started successfully!"
    echo "📊 Frontend: http://localhost:3000"
    echo "🔌 Backend API: http://localhost:5000"
    echo "🗄️  MongoDB: localhost:27017"
    ;;
  "stop")
    echo "🛑 Stopping Metadata Editor services..."
    docker compose down
    echo "✅ Services stopped successfully!"
    ;;
  "restart")
    echo "🔄 Restarting Metadata Editor services..."
    docker compose down
    docker compose up -d
    echo "✅ Services restarted successfully!"
    ;;
  "logs")
    echo "📋 Showing logs for all services..."
    docker compose logs -f
    ;;
  "status")
    echo "📈 Service status:"
    docker compose ps
    ;;
  "clean")
    echo ""
    echo "⚠️  WARNING: 'clean' is a DESTRUCTIVE action."
    echo "    It removes containers, named volumes (MongoDB data will be LOST),"
    echo "    and orphan containers, then rebuilds all images with --no-cache."
    echo ""
    read -r -p "    Type CLEAN to proceed, or press Enter to cancel: " CONFIRM
    CONFIRM=$(echo "$CONFIRM" | tr '[:lower:]' '[:upper:]')
    if [ "$CONFIRM" != "CLEAN" ]; then
        echo "🚫 Cleanup cancelled. No changes were made."
        exit 0
    fi
    echo "🧹 Cleaning up containers and images..."
    docker compose down -v --remove-orphans
    docker compose build --no-cache
    echo "✅ Cleanup completed!"
    ;;
  "build")
    if [ -n "$2" ]; then
        echo "🔨 Building service: $2 ..."
        docker compose build "$2"
    else
        echo "🔨 Building all services..."
        docker compose build
    fi
    echo "✅ Build completed!"
    ;;
  *)
    echo "🔧 Metadata Editor Docker Management"
    echo ""
    echo "Usage: $0 {start|stop|restart|logs|status|build [service]|clean}"
    echo ""
    echo "Services: mongodb, backend, frontend (from docker-compose.yml)"
    echo ""
    echo "Commands:"
    echo "  start   - Start all services"
    echo "  stop    - Stop all services"
    echo "  restart - Restart all services"
    echo "  logs    - Show logs from all services"
    echo "  status  - Show service status"
    echo "  build   - Build all services, or one service if a name is given (e.g. build backend)"
    echo "  clean   - DESTRUCTIVE: remove containers, volumes, and rebuild with --no-cache"
    echo "            (requires typed confirmation)"
    echo ""
    exit 1
    ;;
esac
