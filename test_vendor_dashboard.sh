#!/bin/bash

# ====================== VENDOR DASHBOARD API TESTING SCRIPT ======================
# Complete testing script for all vendor dashboard endpoints
# Base URL: http://localhost:5001/api
# User: Aman Kumar (thisisaman408@gmail.com)

# Set your authentication token and base URL
TOKEN="eyJhbGciOiJSUzI1NiIsImtpZCI6IjQ3YWU0OWM0YzlkM2ViODVhNTI1NDA3MmMzMGQyZThlNzY2MWVmZTEiLCJ0eXAiOiJKV1QifQ.eyJuYW1lIjoiQW1hbiBLdW1hciIsInBpY3R1cmUiOiJodHRwczovL2xoMy5nb29nbGV1c2VyY29udGVudC5jb20vYS9BQ2c4b2NLeDBadWlLR1plRWxSc2pRREs4UjdaMUhwQzZBX3RLV3FTdEhfcVBDNHZSb296UVhaWj1zOTYtYyIsInJvbGUiOiJ1c2VyIiwidXNlcklkIjoiNjg3MTdkOGI2ODk1MWMxOGViMGVlMmExIiwiaXNzIjoiaHR0cHM6Ly9zZWN1cmV0b2tlbi5nb29nbGUuY29tL2ludGVyaW9yZGVzaWduLWVlOWNmIiwiYXVkIjoiaW50ZXJpb3JkZXNpZ24tZWU5Y2YiLCJhdXRoX3RpbWUiOjE3NTIzNTA2NTIsInVzZXJfaWQiOiJjUEs5bDZ6NllFZXJDN29oQnlSb1M0a1RrNkgyIiwic3ViIjoiY1BLOWw2ejZZRWVyQzdvaEJ5Um9TNGtUazZIMiIsImlhdCI6MTc1MjM1MDY1MiwiZXhwIjoxNzUyMzU0MjUyLCJlbWFpbCI6InRoaXNpc2FtYW40MDhAZ21haWwuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsImZpcmViYXNlIjp7ImlkZW50aXRpZXMiOnsiZ29vZ2xlLmNvbSI6WyIxMDUzMjk4MzAzNjIzMzQ0NTQ3MjMiXSwiZW1haWwiOlsidGhpc2lzYW1hbjQwOEBnbWFpbC5jb20iXX0sInNpZ25faW5fcHJvdmlkZXIiOiJnb29nbGUuY29tIn19.d6nr_RqsWaPQyKtUWsX24xWaNffyQiEbV70Lgqp7dxOvl8OPk1aQYx78KxMvKwxuMjgIaqjJscKto5XQxnwfDT5Bq8TvN9KTmMgqmEa-zEgymVOxm93T7YJcWcHc1SEVP22liDHrEOGR1VG8uLcC67nAIHwRcukiAnRpzG9wuPb_nyzCI-sWXuGjWkZab7GnZspfrwtDUaU4oa8XRYg598Q4rpPeL-cq4SOXK4AkMWrxwL-jg9AVBSqT3m7pHV0PNuBnkKAw2x8l1WKg27zp9K3Ls75hs1r6XjLWl6mSD1R07PnkCIO4KDBqGgbe-mHLjQVUJPt3lkXZo3uunp4xsw"
BASE_URL="http://localhost:5001/api"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Function to print colored headers
print_header() {
    echo -e "\n${CYAN}=================================="
    echo -e "$1"
    echo -e "==================================${NC}\n"
}

print_step() {
    echo -e "${YELLOW}📊 $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Function to make API request with error handling
api_request() {
    local endpoint=$1
    local description=$2
    local method=${3:-GET}
    
    print_step "Testing: $description"
    echo -e "${PURPLE}Endpoint: ${method} ${BASE_URL}${endpoint}${NC}"
    
    response=$(curl -s -w "\n%{http_code}" -X $method "${BASE_URL}${endpoint}" \
        -H "Authorization: Bearer ${TOKEN}" \
        -H "Content-Type: application/json")
    
    # Extract HTTP status code (last line)
    http_code=$(echo "$response" | tail -n1)
    # Extract response body (all but last line)
    response_body=$(echo "$response" | sed '$d')
    
    echo -e "${PURPLE}HTTP Status: $http_code${NC}"
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
        print_success "Success! Response received"
        echo "$response_body" | jq '.' 2>/dev/null || echo "$response_body"
    elif [ "$http_code" = "401" ]; then
        print_error "Unauthorized - Token may be expired"
        echo "$response_body" | jq '.' 2>/dev/null || echo "$response_body"
    elif [ "$http_code" = "403" ]; then
        print_error "Forbidden - Insufficient permissions"
        echo "$response_body" | jq '.' 2>/dev/null || echo "$response_body"
    elif [ "$http_code" = "404" ]; then
        print_error "Not Found - Endpoint may not exist"
        echo "$response_body" | jq '.' 2>/dev/null || echo "$response_body"
    elif [ "$http_code" = "500" ]; then
        print_error "Server Error - Backend issue"
        echo "$response_body" | jq '.' 2>/dev/null || echo "$response_body"
    else
        print_error "Unexpected response code: $http_code"
        echo "$response_body" | jq '.' 2>/dev/null || echo "$response_body"
    fi
    
    echo -e "\n${CYAN}-----------------------------------${NC}"
}

# Function to test token validity
test_token_validity() {
    print_header "🔐 TOKEN VALIDATION"
    
    # Decode JWT payload (basic check)
    payload=$(echo "$TOKEN" | cut -d'.' -f2)
    # Add padding if needed
    padding=$((4 - ${#payload} % 4))
    if [ $padding -ne 4 ]; then
        payload="$payload$(printf '%*s' $padding | tr ' ' '=')"
    fi
    
    decoded=$(echo "$payload" | base64 -d 2>/dev/null)
    if [ $? -eq 0 ]; then
        print_success "Token structure is valid"
        echo "$decoded" | jq '.' 2>/dev/null || echo "$decoded"
        
        # Check expiration
        exp=$(echo "$decoded" | jq '.exp' 2>/dev/null)
        if [ "$exp" != "null" ] && [ -n "$exp" ]; then
            current_time=$(date +%s)
            if [ "$exp" -gt "$current_time" ]; then
                print_success "Token is not expired"
                expires_in=$((exp - current_time))
                print_info "Token expires in $expires_in seconds"
            else
                print_error "Token is expired!"
            fi
        fi
    else
        print_error "Token format is invalid"
    fi
}

# Function to test all vendor dashboard endpoints
test_vendor_endpoints() {
    print_header "🏢 VENDOR DASHBOARD ENDPOINTS"
    
    # Test vendor profile first
    api_request "/vendors/profile" "Get Vendor Profile"
    
    # Test vendor dashboard stats
    api_request "/vendors/dashboard/stats" "Get Vendor Dashboard Stats"
    
    # Test vendor analytics
    api_request "/vendors/recent-activities" "Get Recent Activities"
    
    # Test vendor performance
    api_request "/vendors/performance" "Get Performance Metrics"
    
    # Test vendor plan
    api_request "/vendors/plan" "Get Vendor Plan"
}

# Function to test review endpoints
test_review_endpoints() {
    print_header "⭐ REVIEW ENDPOINTS"
    
    # Test review statistics
    api_request "/reviews/vendor/stats" "Get Review Statistics"
    
    # Test vendor reviews
    api_request "/reviews/vendor/my-reviews" "Get My Reviews"
}

# Function to test product endpoints
test_product_endpoints() {
    print_header "📦 PRODUCT ENDPOINTS"
    
    # Test product dashboard stats
    api_request "/products/vendor/dashboard-stats" "Get Product Dashboard Stats"
    
    # Test vendor products
    api_request "/products/vendor/my-products" "Get My Products"
    
    # Test top products
    api_request "/products/vendor/top-products" "Get Top Products"
}

# Function to test category endpoints
test_category_endpoints() {
    print_header "🏷️  CATEGORY ENDPOINTS"
    
    # Test category statistics
    api_request "/categories/stats" "Get Category Statistics"
    
    # Test parent categories
    api_request "/categories/parents" "Get Parent Categories"
    
    # Test vendor categories
    api_request "/categories/my-categories" "Get My Categories"
}

# Function to test message endpoints
test_message_endpoints() {
    print_header "💬 MESSAGE ENDPOINTS"
    
    # Test message statistics
    api_request "/messages/vendor/stats" "Get Message Statistics"
    
    # Test unread count
    api_request "/messages/vendor/unread-count" "Get Unread Message Count"
    
    # Test vendor messages
    api_request "/messages/vendor/messages" "Get Vendor Messages"
}

# Function to run comprehensive health check
run_health_check() {
    print_header "🏥 SYSTEM HEALTH CHECK"
    
    # Test basic connectivity
    if curl -s --max-time 5 "$BASE_URL" > /dev/null; then
        print_success "Backend server is reachable"
    else
        print_error "Backend server is not reachable"
        return 1
    fi
    
    # Test authentication endpoint
    api_request "/vendors/profile" "Authentication Test"
}

# Function to run performance test
run_performance_test() {
    print_header "⚡ PERFORMANCE TEST"
    
    endpoints=(
        "/vendors/profile"
        "/reviews/vendor/stats"
        "/products/vendor/dashboard-stats"
        "/categories/stats"
        "/messages/vendor/stats"
    )
    
    total_time=0
    successful_requests=0
    
    for endpoint in "${endpoints[@]}"; do
        print_step "Testing performance for: $endpoint"
        
        start_time=$(date +%s%N)
        response=$(curl -s -w "%{http_code}" "${BASE_URL}${endpoint}" \
            -H "Authorization: Bearer ${TOKEN}" \
            -H "Content-Type: application/json")
        end_time=$(date +%s%N)
        
        http_code=$(echo "$response" | tail -c 4)
        duration=$(( (end_time - start_time) / 1000000 )) # Convert to milliseconds
        
        if [ "$http_code" = "200" ]; then
            print_success "✅ $endpoint - ${duration}ms"
            successful_requests=$((successful_requests + 1))
        else
            print_error "❌ $endpoint - Failed (${http_code})"
        fi
        
        total_time=$((total_time + duration))
    done
    
    average_time=$((total_time / ${#endpoints[@]}))
    print_info "Average response time: ${average_time}ms"
    print_info "Successful requests: ${successful_requests}/${#endpoints[@]}"
}

# Main execution function
main() {
    clear
    echo -e "${PURPLE}"
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║              VENDOR DASHBOARD API TESTING SUITE              ║"
    echo "║                                                              ║"
    echo "║  User: Aman Kumar (thisisaman408@gmail.com)                  ║"
    echo "║  Base URL: http://localhost:5001/api                         ║"
    echo "║  Date: $(date +'%Y-%m-%d %H:%M:%S')                          ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}\n"
    
    print_info "Starting comprehensive API testing..."
    print_info "Make sure your backend server is running on localhost:5001"
    echo ""
    
    # Check if jq is installed
    if ! command -v jq &> /dev/null; then
        print_error "jq is not installed. Install it for better JSON formatting:"
        echo "  macOS: brew install jq"
        echo "  Ubuntu: sudo apt-get install jq"
        echo ""
    fi
    
    # Check if curl is installed
    if ! command -v curl &> /dev/null; then
        print_error "curl is not installed. Please install curl to run this script."
        exit 1
    fi
    
    # Run all tests
    test_token_validity
    run_health_check
    test_vendor_endpoints
    test_review_endpoints
    test_product_endpoints
    test_category_endpoints
    test_message_endpoints
    run_performance_test
    
    # Final summary
    print_header "📋 TEST SUMMARY"
    print_success "All API endpoint tests completed!"
    print_info "Check the responses above for any errors or issues"
    print_info "If you see 401/403 errors, your token may have expired"
    print_info "If you see 404 errors, the endpoints may not be implemented yet"
    
    echo -e "\n${PURPLE}╔══════════════════════════════════════════════════════════════╗"
    echo "║                     TESTING COMPLETE                        ║"
    echo "╚══════════════════════════════════════════════════════════════╝${NC}\n"
}

# Run the main function
main "$@"
