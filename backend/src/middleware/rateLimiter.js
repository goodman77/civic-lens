/* 
	? Rate Limiting
	* handling how many requests our app can accept
	* prevents DDoS attacks
	* it only handles single IP address
	* can be configured to handle different IP's
	* helmet is a dependency we can use instead
	
	? Building rate limiter
	* we need the following
	* IP of where it's coming from
	* count of attempts
	* Time constraint
	* reset after time constraint
	* res handling too many requests
*/

// Limit for each IP address: 60 requests per minute across all /auth routes
const MAX_REQUESTS = 60
const WINDOW_MS = 60000

let requests = {}

let rateLimiter = (req, res, next) => {
	let ip = req.ip
	let now = Date.now()

	// if no record found, create a record with ip & time
	if (!requests[ip]) {
		requests[ip] = {
			count: 1,
			startTime: now
		}
		return next()
	}
	
	// if record found, check if the window (60 seconds) has passed and reset it
	if (now - requests[ip].startTime >= WINDOW_MS) {
		requests[ip] = {
			count: 1,
			startTime: now
		}
	}

	// if record exists AND its inside the window, increment count
	requests[ip].count++

	// if the count is over the limit inside the window, BLOCK
	if (requests[ip].count > MAX_REQUESTS) {
		return res.status(429).json({
			message: "Too many requests"
		})
	}
	
	next()
}

module.exports = rateLimiter