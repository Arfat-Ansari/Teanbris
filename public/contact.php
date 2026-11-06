<?php
/**
 * CONTACT FORM SYSTEM - Teanbris Studio
 * Supports JSON POST parsing (AJAX/Fetch) and standard form data.
 */

// 1. Setup CORS & Headers
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// 2. Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed. Please use POST.']);
    exit();
}

// 3. Get JSON POST body (Fetch API)
$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

// Fallback to standard POST data if not JSON
if (!$data) {
    $data = $_POST;
}

// 4. Sanitize and Validate Inputs
function sanitize_text($string) {
    $string = trim($string);
    $string = stripslashes($string);
    $string = htmlspecialchars($string, ENT_QUOTES, 'UTF-8');
    return $string;
}

$name = isset($data['name']) ? sanitize_text($data['name']) : '';
$email = isset($data['email']) ? filter_var(sanitize_text($data['email']), FILTER_SANITIZE_EMAIL) : '';
$phone = isset($data['phone']) ? sanitize_text($data['phone']) : 'N/A';
$service = isset($data['service']) ? sanitize_text($data['service']) : 'General Inquiry';
$message = isset($data['message']) ? sanitize_text($data['message']) : '';
$honey = isset($data['_honey']) ? sanitize_text($data['_honey']) : '';

// 5. Basic Spam Protection (Honeypot)
if (!empty($honey)) {
    // Honeypot triggered by a bot, silently accept but don't process
    http_response_code(200);
    echo json_encode(['success' => true, 'message' => 'Message sent successfully.']);
    exit();
}

// Rate Limiting (Optional primitive IP based block)
// Uncomment if needed:
/*
$ip = $_SERVER['REMOTE_ADDR'];
$cache_file = "/tmp/contact_rate_" . md5($ip);
if(file_exists($cache_file) && time() - filemtime($cache_file) < 60) {
    http_response_code(429);
    echo json_encode(['success' => false, 'message' => 'Please wait a minute before submitting again.']);
    exit();
}
touch($cache_file);
*/

// 6. Mandatory field validation
if (empty($name) || empty($email) || empty($message)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Please fill in all required fields.']);
    exit();
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Please provide a valid email format.']);
    exit();
}

// 7. Prevent Header Injection (CRLF in email/name)
if (preg_match("/[\r\n]/", $name) || preg_match("/[\r\n]/", $email)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid characters detected in name or email.']);
    exit();
}

// 8. Prepare Email Data
$to = 'official@teanbrisstudio.in';
$subject = 'New Contact Form Submission - ' . $service;
$ip_address = $_SERVER['REMOTE_ADDR'] ?? 'Unknown';
$timestamp = date("Y-m-d H:i:s T");

$email_body = "You have received a new contact form submission.\n\n";
$email_body .= "=======================================\n";
$email_body .= "Name       : {$name}\n";
$email_body .= "Email      : {$email}\n";
$email_body .= "Phone      : {$phone}\n";
$email_body .= "Capability : {$service}\n";
$email_body .= "=======================================\n\n";
$email_body .= "Message:\n{$message}\n\n";
$email_body .= "=======================================\n";
$email_body .= "Technical Details:\n";
$email_body .= "IP Address : {$ip_address}\n";
$email_body .= "Timestamp  : {$timestamp}\n";

// 9. Set Email Headers
// Note: For Hostinger, the 'From' address must be a real domain email. We'll use your official email.
$headers = "From: official@teanbrisstudio.in\r\n";
$headers .= "Reply-To: {$email}\r\n";
$headers .= "X-Mailer: PHP/" . phpversion();

/*
 * Note on SMTP:
 * Hostinger routes PHP mail() automatically through its authenticated SMTP layer 
 * when the 'From' address matches the registered domain.
 * If direct SMTP via PHPMailer is needed in the future, integration is supported.
 */

try {
    // 10. Send Email using PHP mail()
    $mail_sent = mail($to, $subject, $email_body, $headers);

    if ($mail_sent) {
        http_response_code(200);
        echo json_encode(['success' => true, 'message' => 'Message sent successfully. We will get back to you soon.']);
    } else {
        throw new Exception("mail() function returned false.");
    }
} catch (Exception $e) {
    http_response_code(500);
    // Log the error
    error_log("Mail sending failed: " . $e->getMessage());
    echo json_encode([
        'success' => false, 
        'message' => 'Failed to send message. Please try again or email us directly at official@teanbrisstudio.in'
    ]);
}
?>
