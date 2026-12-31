import { BadRequestException } from "@nestjs/common";
import { randomInt } from "crypto";
import { Types } from "mongoose";

// helpers/string.helper.ts
export function capitalize(value: string) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

//
export function truncate(value: string, length: number) {
    return value.length > length
        ? value.slice(0, length) + '...'
        : value;
}

// src/common/helpers/generate-code.helper.ts
export function generateCode(length = 6, referral = false): string {
    let characters = '0123456789';

    if(referral) {
        characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    }

    return Array.from({ length }, () =>
    characters[randomInt(characters.length)],
    ).join('');
}

export function parseExpirationToMs(
  rawExpiration: string | Date,
  defaultOffset = '+01:00', // Adjust to 'Z' if provider timestamps are UTC
): number {
  if (rawExpiration instanceof Date) {
    const ms = rawExpiration.getTime();
    if (Number.isNaN(ms)) {
      throw new BadRequestException('Invalid Date value for link_expiration');
    }
    return ms;
  }

  const trimmed = rawExpiration.trim();
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const normalized = hasTimezone ? trimmed : `${trimmed}${defaultOffset}`;

  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) {
    throw new BadRequestException(`Invalid link_expiration format: ${rawExpiration}`);
  }

  return ms;
}

export function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function assertObjectId(id: string, label: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) {
    throw new BadRequestException(`Invalid ${label}`);
  }
  return new Types.ObjectId(id);
}

// utils/string.util.ts

export function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
