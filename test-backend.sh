#!/bin/bash

# Production Backend API Testing Script - SIMPLIFIED VERSION
# Uses pre-generated working tokens and IDs

# Configuration
BASE_URL="http://localhost:5001"
API_URL="${BASE_URL}/api"
IMAGE_FILE="image.png"
TEST_OUTPUT_DIR="test_results"
LOG_FILE="${TEST_OUTPUT_DIR}/test_log.txt"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

USER_TOKEN="eyJhbGciOiJSUzI1NiIsImtpZCI6IjQ3YWU0OWM0YzlkM2ViODVhNTI1NDA3MmMzMGQyZThlNzY2MWVmZTEiLCJ0eXAiOiJKV1QifQ.eyJyb2xlIjoidXNlciIsInVzZXJJZCI6IjY4NmViYjZkMzNjZjliYTg3MWRiODQ4MiIsImVtYWlsIjoidGVzdHVzZXJAZXhhbXBsZS5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwiaXNzIjoiaHR0cHM6Ly9zZWN1cmV0b2tlbi5nb29nbGUuY29tL2ludGVyaW9yZGVzaWduLWVlOWNmIiwiYXVkIjoiaW50ZXJpb3JkZXNpZ24tZWU5Y2YiLCJhdXRoX3RpbWUiOjE3NTIwODk5NjgsInVzZXJfaWQiOiJ0ZXN0dXNlckBleGFtcGxlLmNvbSIsInN1YiI6InRlc3R1c2VyQGV4YW1wbGUuY29tIiwiaWF0IjoxNzUyMDg5OTY4LCJleHAiOjE3NTIwOTM1NjgsImZpcmViYXNlIjp7ImlkZW50aXRpZXMiOnt9LCJzaWduX2luX3Byb3ZpZGVyIjoiY3VzdG9tIn19.jx34IRcgZF_a8zZAa_mUu5o1sLmAagLunTvCewJSOYn69Y4o8Np0_7dmeBCduMXkc2FNWH8kNsf2HXNpVoz6TnEEK8GIoryCLw_5lVDD2l6BoxjLqB1WaOjhaPMi1wLxRldfLMHIAw9o1XqszUa-rMPN77r2Sp25sve38asOIBR0t0PJ278kGgGORqd6E50FqzNtqdbXYKJl87uUeheZGyYCGiIuf0wdz5PDeQ-qlW5l8VeHsfCGIK2h6YPyYZmoUoUX-oGxZuqzxoPPUtrJiEJt2pkzsw6WTTd1lAtG-TKATRr0YozTpwP4RHMMDx1fCH65i6SBs3twOaMGpAqwyA"

VENDOR_TOKEN="eyJhbGciOiJSUzI1NiIsImtpZCI6IjQ3YWU0OWM0YzlkM2ViODVhNTI1NDA3MmMzMGQyZThlNzY2MWVmZTEiLCJ0eXAiOiJKV1QifQ.eyJyb2xlIjoidmVuZG9yIiwidXNlcklkIjoiNjg2ZWJiODEzM2NmOWJhODcxZGI4NDg1IiwiZW1haWwiOiJ0ZXN0dmVuZG9yQGV4YW1wbGUuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsImlzcyI6Imh0dHBzOi8vc2VjdXJldG9rZW4uZ29vZ2xlLmNvbS9pbnRlcmlvcmRlc2lnbi1lZTljZiIsImF1ZCI6ImludGVyaW9yZGVzaWduLWVlOWNmIiwiYXV0aF90aW1lIjoxNzUyMDg5OTY5LCJ1c2VyX2lkIjoidGVzdHZlbmRvckBleGFtcGxlLmNvbSIsInN1YiI6InRlc3R2ZW5kb3JAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTIwODk5NjksImV4cCI6MTc1MjA5MzU2OSwiZmlyZWJhc2UiOnsiaWRlbnRpdGllcyI6e30sInNpZ25faW5fcHJvdmlkZXIiOiJjdXN0b20ifX0.DW0lnN_U_DdvBWGQah8apxZzxNJecSeSI_SpL7GM1Ri01phXh38qTXkYq_n-A-opXo7tsqTuv0pNcCtMw5Qr2A-XCmk7CvjlaXY55XvefEPHDp5610OOQEHMXyTKniW9tE5c-nPPnBsuLsbAax7gbi5rj2pHFowRVGUIIc4X5a7LIjLsOfu0LWBTXxTwdIxnfvfxeyJ1jfN7YTuy4TV5YW9w0jzmFNiNeNyk4KJGMBuRJ8DW0cYjjgeam__n_Q10uKoMjETaLyb1RqZ9XuJVbheLm5TFWyWHfkFWmpFjS5k94ixuZatuWMAIraO4kAUQ-nBGfwPi_5vyna7Ff2OMdw"

ADMIN_TOKEN="eyJhbGciOiJSUzI1NiIsImtpZCI6IjQ3YWU0OWM0YzlkM2ViODVhNTI1NDA3MmMzMGQyZThlNzY2MWVmZTEiLCJ0eXAiOiJKV1QifQ.eyJyb2xlIjoiYWRtaW4iLCJ1c2VySWQiOiI2ODZlYmI4MjMzY2Y5YmE4NzFkYjg0ODgiLCJlbWFpbCI6InRlc3RhZG1pbkBleGFtcGxlLmNvbSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJpc3MiOiJodHRwczovL3NlY3VyZXRva2VuLmdvb2dsZS5jb20vaW50ZXJpb3JkZXNpZ24tZWU5Y2YiLCJhdWQiOiJpbnRlcmlvcmRlc2lnbi1lZTljZiIsImF1dGhfdGltZSI6MTc1MjA4OTk3MCwidXNlcl9pZCI6InRlc3RhZG1pbkBleGFtcGxlLmNvbSIsInN1YiI6InRlc3RhZG1pbkBleGFtcGxlLmNvbSIsImlhdCI6MTc1MjA4OTk3MCwiZXhwIjoxNzUyMDkzNTcwLCJmaXJlYmFzZSI6eyJpZGVudGl0aWVzIjp7fSwic2lnbl9pbl9wcm92aWRlciI6ImN1c3RvbSJ9fQ.JVwNcRusGPiBJnvnUYPrfM8trDlDql59i39IDCcwsGBthoAApAX-6vpwIw9KilU9wsQvXpTd3NmpCfXVD47ySeG-SA1vdcE0YnPugAWx7oqdcGCGetMrBCEMEv6gc_FR3HrOdOk180pTj3uKAgZ1a2Sw5hwgcW9RHlJ6oOrEpohb7Gq_XiqXgXTL8W7apEMuQA0mhUBtZuFKQupTLZ7WeaKhrDASFgTrcBEvt9mnQM_OYuB8Bgddv_CuYZomv0uD83b5ynif3usOw7by0fq-sl83Dk-31aY2js7ToRjYOE3rLbrdBZO4mWzxCJJmUnXj51mWtjEFMJrhVl2a7Gjr9Q"

VENDOR_ID="686ebb8133cf9ba871db8485"
PRODUCT_ID="686ec57233cf9ba871db872e"
MESSAGE_ID="686ec57333cf9ba871db8735"
REVIEW_ID="686ec57333cf9ba871db873a"


# Test user data
USER_EMAIL="testuser@example.com"
VENDOR_EMAIL="testvendor@example.com"
ADMIN_EMAIL="testadmin@example.com"

# Test statistics
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Setup function
setup() {
    echo -e "${BLUE}Setting up production test environment...${NC}"
    
    mkdir -p "$TEST_OUTPUT_DIR"
    > "$LOG_FILE"
    
    if [[ ! -f "$IMAGE_FILE" ]]; then
        echo -e "${RED}Error: image.png not found in root directory${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}Setup complete!${NC}"
    echo -e "${BLUE}Using pre-configured tokens and IDs:${NC}"
    echo "User Token: ${USER_TOKEN:0:50}..."
    echo "Vendor Token: ${VENDOR_TOKEN:0:50}..."
    echo "Admin Token: ${ADMIN_TOKEN:0:50}..."
    echo "Vendor ID: $VENDOR_ID"
    echo "Product ID: $PRODUCT_ID"
    echo "Message ID: $MESSAGE_ID"
    echo "Review ID: $REVIEW_ID"
}

# Make API call with macOS-compatible response parsing
make_api_call() {
    local method=$1
    local endpoint=$2
    local data=$3
    local token=$4
    local content_type=${5:-"application/json"}
    
    local curl_cmd="curl -s -w '\n%{http_code}'"
    
    if [[ -n "$token" ]]; then
        curl_cmd="$curl_cmd -H 'Authorization: Bearer $token'"
    fi
    
    if [[ "$content_type" == "application/json" ]]; then
        curl_cmd="$curl_cmd -H 'Content-Type: application/json'"
    fi
    
    if [[ -n "$data" && "$method" != "GET" ]]; then
        curl_cmd="$curl_cmd -d '$data'"
    fi
    
    curl_cmd="$curl_cmd -X $method '$API_URL$endpoint'"
    
    echo "$(date): $method $endpoint" >> "$LOG_FILE"
    local response=$(eval $curl_cmd)
    
    # macOS-compatible response parsing
    local http_code=$(echo "$response" | tail -n 1)
    local body=$(echo "$response" | sed '$d')
    
    echo "$body"
}

# Make file upload call
make_upload_call() {
    local method=$1
    local endpoint=$2
    local token=$3
    local form_data=$4
    
    local curl_cmd="curl -s -X $method"
    
    if [[ -n "$token" ]]; then
        curl_cmd="$curl_cmd -H 'Authorization: Bearer $token'"
    fi
    
    curl_cmd="$curl_cmd $form_data '$API_URL$endpoint'"
    
    echo "$(date): $method $endpoint (file upload)" >> "$LOG_FILE"
    eval $curl_cmd
}

# Print test result with statistics
print_result() {
    local test_name=$1
    local result=$2
    local expected=$3
    
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    
    echo -e "${YELLOW}Testing: $test_name${NC}"
    
    if [[ "$result" == *"$expected"* ]]; then
        echo -e "${GREEN}✓ PASS${NC}"
        PASSED_TESTS=$((PASSED_TESTS + 1))
        echo "Response: ${result:0:100}..."
    else
        echo -e "${RED}✗ FAIL${NC}"
        FAILED_TESTS=$((FAILED_TESTS + 1))
        echo "Expected: $expected"ˀ
        echo "Got: ${result:0:150}..."
    fi
    echo "----------------------------------------"
}

# Test health endpoint
test_health() {
    echo -e "${BLUE}Testing Health Endpoint...${NC}"
    
    result=$(curl -s "$BASE_URL/health")
    print_result "Health Check" "$result" "Server is running"
}

# Test login with pre-configured tokens
test_login() {
    echo -e "${BLUE}Testing Login with Pre-configured Tokens...${NC}"
    
    # User login
    local user_login_data='{"token": "'$USER_TOKEN'"}'
    result=$(make_api_call "POST" "/auth/login" "$user_login_data" "")
    print_result "User Login" "$result" "Login successful"
    
    # Vendor login
    local vendor_login_data='{"token": "'$VENDOR_TOKEN'"}'
    result=$(make_api_call "POST" "/auth/login" "$vendor_login_data" "")
    print_result "Vendor Login" "$result" "Login successful"
    
    # Admin login
    local admin_login_data='{"token": "'$ADMIN_TOKEN'"}'
    result=$(make_api_call "POST" "/auth/login" "$admin_login_data" "")
    print_result "Admin Login" "$result" "Login successful"
}

# Test profile endpoints
test_profiles() {
    echo -e "${BLUE}Testing Profile Endpoints...${NC}"
    
    # Get user profile
    result=$(make_api_call "GET" "/auth/profile" "" "$USER_TOKEN")
    print_result "Get User Profile" "$result" "testuser@example.com"
    
    # Get vendor profile
    result=$(make_api_call "GET" "/auth/profile" "" "$VENDOR_TOKEN")
    print_result "Get Vendor Profile" "$result" "testvendor@example.com"
    
    # Update user profile
    local update_data='{"name": "Updated Test User", "phone": "9876543213"}'
    result=$(make_api_call "PUT" "/users/profile" "$update_data" "$USER_TOKEN")
    print_result "Update User Profile" "$result" "Profile updated successfully"
    
    # Update user profile with image
    local form_data="-F 'profileImage=@$IMAGE_FILE' -F 'name=User With Image'"
    result=$(make_upload_call "PUT" "/users/profile" "$USER_TOKEN" "$form_data")
    print_result "Update User Profile with Image" "$result" "Profile updated successfully"
}

# Test product operations
test_products() {
    echo -e "${BLUE}Testing Product Operations...${NC}"
    
    # Get all products
    result=$(make_api_call "GET" "/products" "" "")
    print_result "Get All Products" "$result" "products"
    
    # Get specific product
    result=$(make_api_call "GET" "/products/$PRODUCT_ID" "" "")
    print_result "Get Specific Product" "$result" "product"
    
    # Get product categories
    result=$(make_api_call "GET" "/products/categories" "" "")
    print_result "Get Product Categories" "$result" "categories"
    
    # Get vendor products
    result=$(make_api_call "GET" "/products/vendor/my-products" "" "$VENDOR_TOKEN")
    print_result "Get Vendor Products" "$result" "products"
    
    # Update product
    // In your test script, replace the product update test with:
local update_data='{"name": "Updated Modern Kitchen Design", "shortDescription": "Updated description for modern kitchen", "category": "Kitchen"}'
    result=$(make_api_call "PUT" "/products/$PRODUCT_ID" "$update_data" "$VENDOR_TOKEN")
    print_result "Update Product" "$result" "Product updated successfully"
}

# Test messaging system
test_messaging() {
    echo -e "${BLUE}Testing Messaging System...${NC}"
    
    # Get user messages
    result=$(make_api_call "GET" "/messages/my-messages" "" "$USER_TOKEN")
    print_result "Get User Messages" "$result" "messages"
    
    # Get vendor messages
    result=$(make_api_call "GET" "/messages/vendor/messages" "" "$VENDOR_TOKEN")
    print_result "Get Vendor Messages" "$result" "messages"
    
    # Mark message as read
    result=$(make_api_call "PATCH" "/messages/$MESSAGE_ID/read" "" "$VENDOR_TOKEN")
    print_result "Mark Message as Read" "$result" "marked as read"
    
    # Reply to message
    local reply_data='{"replyMessage": "Thank you for your interest. I would be happy to discuss your requirements."}'
    result=$(make_api_call "POST" "/messages/$MESSAGE_ID/reply" "$reply_data" "$VENDOR_TOKEN")
    print_result "Reply to Message" "$result" "Reply sent successfully"
}

# Test review system
test_reviews() {
    echo -e "${BLUE}Testing Review System...${NC}"
    
    # Get vendor reviews
    result=$(make_api_call "GET" "/reviews/vendor/$VENDOR_ID" "" "")
    print_result "Get Vendor Reviews" "$result" "reviews"
    
    # Get product reviews
    result=$(make_api_call "GET" "/reviews/product/$PRODUCT_ID" "" "")
    print_result "Get Product Reviews" "$result" "reviews"
    
    # Get user reviews
    result=$(make_api_call "GET" "/reviews/my-reviews" "" "$USER_TOKEN")
    print_result "Get User Reviews" "$result" "reviews"
    
    # Update review
    local update_data='{"reviewText": "Updated review: Outstanding work with excellent attention to detail!"}'
    result=$(make_api_call "PUT" "/reviews/$REVIEW_ID" "$update_data" "$USER_TOKEN")
    print_result "Update Review" "$result" "Review updated successfully"
}

# Test favorites system
test_favorites() {
    echo -e "${BLUE}Testing Favorites System...${NC}"
    
    # Add to favorites
    local favorite_data='{"productId": "'$PRODUCT_ID'"}'
    result=$(make_api_call "POST" "/users/favorites" "$favorite_data" "$USER_TOKEN")
    print_result "Add to Favorites" "$result" "added to favorites"
    
    # Get favorites
    result=$(make_api_call "GET" "/users/favorites" "" "$USER_TOKEN")
    print_result "Get Favorites" "$result" "favorites"
    
    # Remove from favorites
    result=$(make_api_call "DELETE" "/users/favorites/$PRODUCT_ID" "" "$USER_TOKEN")
    print_result "Remove from Favorites" "$result" "removed from favorites"
}

# Test search functionality
test_search() {
    echo -e "${BLUE}Testing Search Functionality...${NC}"
    
    # Global search
    result=$(make_api_call "GET" "/search?query=kitchen&type=products" "" "")
    print_result "Global Search" "$result" "products"
    
    # Search suggestions
    result=$(make_api_call "GET" "/search/suggestions?query=kit" "" "")
    print_result "Search Suggestions" "$result" "suggestions"
    
    # Advanced search
    result=$(make_api_call "GET" "/search/advanced?query=kitchen&category=Kitchen&priceMin=50000&priceMax=200000" "" "")
    print_result "Advanced Search" "$result" "products"
}

# Test admin functions
test_admin_functions() {
    echo -e "${BLUE}Testing Admin Functions...${NC}"
    
    # Get pending reviews (admin)
    result=$(make_api_call "GET" "/reviews/admin/pending" "" "$ADMIN_TOKEN")
    print_result "Get Pending Reviews (Admin)" "$result" "reviews"
    
    # Approve review (admin)
    result=$(make_api_call "PATCH" "/reviews/admin/$REVIEW_ID/approve" "" "$ADMIN_TOKEN")
    print_result "Approve Review (Admin)" "$result" "approved successfully"
    
    # Search analytics (admin)
    result=$(make_api_call "GET" "/search/analytics" "" "$ADMIN_TOKEN")
    print_result "Search Analytics (Admin)" "$result" "topSearchTerms"
}

# Test error scenarios
test_error_scenarios() {
    echo -e "${BLUE}Testing Error Scenarios...${NC}"
    
    # Test unauthorized access
    result=$(make_api_call "GET" "/users/profile" "" "")
    print_result "Unauthorized Access" "$result" "No token provided"
    
    # Test invalid endpoint
    result=$(curl -s "$API_URL/invalid-endpoint")
    print_result "Invalid Endpoint" "$result" "Route not found"
    
    # Test invalid token
    result=$(make_api_call "GET" "/auth/profile" "" "invalid_token")
    print_result "Invalid Token" "$result" "Invalid token"
}

# Generate final test report
generate_report() {
    echo -e "${GREEN}=============================================="
    echo -e "PRODUCTION TESTING COMPLETE!"
    echo -e "=============================================="
    echo -e "Total Tests: $TOTAL_TESTS"
    echo -e "Passed: ${GREEN}$PASSED_TESTS${NC}"
    echo -e "Failed: ${RED}$FAILED_TESTS${NC}"
    
    if [[ $TOTAL_TESTS -gt 0 ]]; then
        local success_rate=$(( (PASSED_TESTS * 100) / TOTAL_TESTS ))
        echo -e "Success Rate: $success_rate%"
    fi
    
    echo -e "=============================================="
    echo -e "${YELLOW}Detailed logs: $LOG_FILE${NC}"
    echo -e "${YELLOW}Test results: $TEST_OUTPUT_DIR${NC}"
}

# Main execution function
main() {
    echo -e "${GREEN}Starting Production Backend API Testing...${NC}"
    echo "=============================================="
    
    setup
    
    # Run all tests with pre-configured tokens
    test_health
    test_login
    test_profiles
    test_products
    test_messaging
    test_reviews
    test_favorites
    test_search
    test_admin_functions
    test_error_scenarios
    
    generate_report
}

# Run the tests
main "$@"
