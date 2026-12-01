"use strict";
// The one place that decides who may touch which school's data.
//
// Every request gets a context from its session:
//   { user, role, homeSchoolId, actingSchoolId, schoolId }
// schoolId is the school the person is working in:
//   - school_admin / school_staff: always their own school (cannot change)
//   - super_admin: the school they are "viewing as", or null
// Routes under /platform/api/schools/:id call access(ctx, id, "read"|"write")
// before anything else; it throws 403 on any cross-school access.

const ROLES = ["super_admin", "school_admin", "school_staff"];

function forbidden(msg = "You don't have access to this school.") {
  return Object.assign(new Error("forbidden"), { status: 403, problems: [msg] });
}

function contextFrom(sessionRow) {
  if (!sessionRow || sessionRow.status !== "active") return null;
  const role = sessionRow.role;
  if (!ROLES.includes(role)) return null;
  const isSuper = role === "super_admin";
  if (!isSuper && sessionRow.school_status !== "active") return null; // paused school: signed out everywhere
  const acting = isSuper ? sessionRow.acting_school_id || null : null;
  return {
    user: { id: sessionRow.id, email: sessionRow.email, name: sessionRow.name, role, school_id: sessionRow.school_id },
    role,
    isSuper,
    homeSchoolId: isSuper ? null : sessionRow.school_id,
    actingSchoolId: acting,
    schoolId: isSuper ? acting : sessionRow.school_id,
  };
}

// Throws unless ctx may read/write the given school.
function access(ctx, schoolId, mode = "read") {
  if (!ctx) throw Object.assign(new Error("unauthorized"), { status: 401, problems: ["Please sign in."] });
  if (!schoolId) throw forbidden();
  if (ctx.isSuper) return true;                         // super admins can see and manage every school
  if (ctx.homeSchoolId !== schoolId) throw forbidden(); // never another school's data
  if (mode === "write" && ctx.role !== "school_admin") throw forbidden("Your role is view only. Ask a school admin to make this change.");
  return true;
}

function requireSuper(ctx) {
  if (!ctx) throw Object.assign(new Error("unauthorized"), { status: 401, problems: ["Please sign in."] });
  if (!ctx.isSuper) throw forbidden("Only platform admins can do this.");
  return true;
}

module.exports = { contextFrom, access, requireSuper, ROLES };
