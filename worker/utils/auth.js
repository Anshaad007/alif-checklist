/**
 * Authentication utilities for Cloudflare Workers
 * Using Web Crypto API and jose for JWT
 */

import * as jose from 'jose';

/**
 * Hash password using Web Crypto API (replaces bcrypt)
 */
export async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Compare password with hash
 */
export async function comparePassword(password, hash) {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
}

/**
 * Generate JWT token
 */
export async function generateToken(userId, secret) {
  const jwtSecret = new TextEncoder().encode(secret);
  
  const token = await new jose.SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .setIssuedAt()
    .sign(jwtSecret);
  
  return token;
}

/**
 * Verify JWT token
 */
export async function verifyToken(token, secret) {
  try {
    const jwtSecret = new TextEncoder().encode(secret);
    const { payload } = await jose.jwtVerify(token, jwtSecret);
    return payload;
  } catch (error) {
    return null;
  }
}

/**
 * Extract token from Authorization header
 */
export function extractToken(request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}

/**
 * Authentication middleware
 */
export async function authenticate(request, env) {
  const token = extractToken(request);
  if (!token) {
    return null;
  }
  
  const payload = await verifyToken(token, env.JWT_SECRET);
  if (!payload) {
    return null;
  }
  
  return payload;
}
