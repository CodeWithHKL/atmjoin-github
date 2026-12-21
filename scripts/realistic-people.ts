import type { Gender } from "@/generated/prisma/enums";
import { makePick } from "./panel-cohort";

// Generates applicants for demo-realistic.demo.ts. All names and contact details are invented.

export const pick = makePick(20261222);
export const one = <T,>(items: readonly T[]): T => items[pick(0, items.length - 1)];
/** Average of three picks, so values cluster around the middle of the range. */
export const bell = (min: number, max: number): number => Math.round((pick(min, max) + pick(min, max) + pick(min, max)) / 3);
export const chance = (percent: number): boolean => pick(1, 100) <= percent;

const MALAY_MALE = ["Muhammad Aiman", "Ahmad Danial", "Mohd Hafiz", "Amirul Hakim", "Syafiq Iskandar", "Faris Imran", "Haziq Firdaus", "Irfan Hakimi", "Luqman Hakim", "Adam Rayyan", "Khairul Anuar", "Hariz Fikri", "Azri Danish", "Fakhrul Razi", "Izzat Hakimi", "Syahmi Aqil", "Arif Zulkarnain", "Naufal Amin", "Muhammad Taufiq", "Ahmad Syazwan", "Wan Ahmad Fahmi", "Nik Muhammad Amir", "Megat Irfan", "Shahril Nizam", "Hakim Najmi", "Zarif Aiman", "Danish Haikal", "Mohd Ridhwan"];
const MALAY_FEMALE = ["Nur Aisyah", "Nurul Izzati", "Farah Nadia", "Aina Sofea", "Nur Syahirah", "Puteri Balqis", "Hani Amira", "Nur Hidayah", "Siti Khadijah", "Amira Natasha", "Nadia Husna", "Wan Nur Iman", "Nik Nur Alia", "Intan Syafiqah", "Nurul Ain", "Siti Aminah", "Liyana Batrisyia", "Anis Farhana"];
const MALAY_FATHER = ["Rahman", "Ismail", "Hassan", "Abdullah", "Yusof", "Salleh", "Karim", "Zakaria", "Rosli", "Azman", "Hamzah", "Kamarudin", "Shamsul", "Mansor", "Ghazali", "Jamaluddin", "Rashid", "Mustafa", "Ibrahim", "Sulaiman", "Mohd Noor", "Baharudin", "Zainal Abidin", "Che Mat", "Othman", "Ramli", "Idris", "Saad"];
const CHINESE_SURNAME = ["Tan", "Lim", "Ng", "Ong", "Goh", "Chan", "Teh", "Khoo", "Loh", "Wong", "Lee", "Yap", "Lau", "Cheah", "Chew", "Foo"];
const CHINESE_MALE = ["Wei Liang", "Zhi Hao", "Kah Seng", "Kai Xuan", "Jun Hao", "Wei Kang", "Boon Keat", "Yi Xiang", "Jia Jun", "Zi Yang", "Chun Kit", "Ming Hui"];
const CHINESE_FEMALE = ["Jia Wen", "Mei Ling", "Shu Ying", "Xin Yi", "Pei Shan", "Kar Yan", "Li Ting", "Wan Qi"];
const INDIAN_MALE = ["Arjun", "Vignesh", "Pravin", "Harish", "Kishen", "Sharvin", "Deeban", "Navin", "Dinesh", "Logan", "Tharun", "Yuvaraj"];
const INDIAN_FEMALE = ["Kavitha", "Thivya", "Shalini", "Yamini", "Divya", "Pavithra", "Keerthana"];
const INDIAN_FATHER = ["Subramaniam", "Murugan", "Raju", "Ganesan", "Maniam", "Nadarajan", "Arumugam", "Chandran", "Krishnan", "Selvaraj"];
const IBAN_MALE = ["Jeffery", "Nelson", "Brandon", "Ricky", "Alvin", "Dexter", "Kelvin", "Edwin"];
const IBAN_FEMALE = ["Melissa", "Clarissa", "Fiona", "Stephanie", "Jacinta", "Lydia"];
const IBAN_FATHER = ["Ngalai", "Ugak", "Jelani", "Jimbun", "Lasah", "Unggat", "Sumping", "Jugah"];

interface HomeState {
  /** State code used in the IC number. */
  code: string;
  places: readonly string[];
}
const PENINSULA: readonly HomeState[] = [
  { code: "01", places: ["81100 Johor Bahru, Johor", "83000 Batu Pahat, Johor", "86000 Kluang, Johor"] },
  { code: "02", places: ["05400 Alor Setar, Kedah", "08000 Sungai Petani, Kedah"] },
  { code: "03", places: ["15400 Kota Bharu, Kelantan", "17000 Pasir Mas, Kelantan"] },
  { code: "04", places: ["75450 Melaka, Melaka", "78000 Alor Gajah, Melaka"] },
  { code: "05", places: ["70300 Seremban, Negeri Sembilan", "72000 Kuala Pilah, Negeri Sembilan"] },
  { code: "06", places: ["25200 Kuantan, Pahang", "28000 Temerloh, Pahang"] },
  { code: "07", places: ["11900 Bayan Lepas, Pulau Pinang", "14000 Bukit Mertajam, Pulau Pinang"] },
  { code: "08", places: ["31400 Ipoh, Perak", "34000 Taiping, Perak", "32000 Sitiawan, Perak"] },
  { code: "09", places: ["01000 Kangar, Perlis"] },
  { code: "10", places: ["40000 Shah Alam, Selangor", "43000 Kajang, Selangor", "41200 Klang, Selangor"] },
  { code: "11", places: ["21080 Kuala Terengganu, Terengganu", "24000 Kemaman, Terengganu"] },
  { code: "14", places: ["53000 Kuala Lumpur", "56000 Kuala Lumpur"] },
];
const EAST: readonly HomeState[] = [
  { code: "12", places: ["88450 Kota Kinabalu, Sabah", "90000 Sandakan, Sabah"] },
  { code: "13", places: ["93350 Kuching, Sarawak", "96000 Sibu, Sarawak", "98000 Miri, Sarawak"] },
];
const STREETS = ["Mawar", "Melati", "Kenanga", "Cempaka", "Seroja", "Dahlia", "Teratai", "Anggerik", "Bakawali", "Raya"];

const usedNames = new Set<string>();
const usedIcNumbers = new Set<string>();

/** Marks an existing person's name and IC number as taken. */
export function reserve(person: { fullName: string; icNumber: string }): void {
  usedNames.add(person.fullName);
  usedIcNumbers.add(person.icNumber);
}

function icNumber(dateOfBirth: string, home: HomeState, gender: Gender): string {
  for (;;) {
    const serial = String(pick(0, 999)).padStart(3, "0");
    const candidate = `${dateOfBirth.slice(2).replaceAll("-", "")}${home.code}${serial}${pick(0, 4) * 2 + (gender === "MALE" ? 1 : 0)}`;
    if (usedIcNumbers.has(candidate)) continue;
    usedIcNumbers.add(candidate);
    return candidate;
  }
}

function makeName(gender: Gender): { fullName: string; home: HomeState } {
  const male = gender === "MALE";
  const group = pick(1, 100);
  if (group <= 70) {
    const fullName = `${one(male ? MALAY_MALE : MALAY_FEMALE)} ${male ? "bin" : "binti"} ${one(MALAY_FATHER)}`;
    return { fullName, home: one(chance(8) ? EAST : PENINSULA) };
  }
  if (group <= 82) return { fullName: `${one(CHINESE_SURNAME)} ${one(male ? CHINESE_MALE : CHINESE_FEMALE)}`, home: one(PENINSULA) };
  if (group <= 91) {
    return { fullName: `${one(male ? INDIAN_MALE : INDIAN_FEMALE)} ${male ? "a/l" : "a/p"} ${one(INDIAN_FATHER)}`, home: one(PENINSULA) };
  }
  return { fullName: `${one(male ? IBAN_MALE : IBAN_FEMALE)} anak ${one(IBAN_FATHER)}`, home: one(EAST) };
}

/** Creates a person whose IC number matches their date of birth, home state and gender. */
export function makePerson(gender: Gender, dateOfBirth: string) {
  let named = makeName(gender);
  while (usedNames.has(named.fullName)) named = makeName(gender);
  usedNames.add(named.fullName);
  const { fullName, home } = named;
  return {
    fullName,
    icNumber: icNumber(dateOfBirth, home, gender),
    phone: `01${one([0, 2, 3, 4, 6, 7, 8, 9])}-${pick(200, 999)} ${pick(1000, 9999)}`,
    address: `No. ${pick(1, 98)}, ${one(["Jalan", "Lorong", "Taman"])} ${one(STREETS)} ${pick(1, 14)}, ${one(home.places)}`,
  };
}
