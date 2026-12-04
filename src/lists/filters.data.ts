// The built-in filters of each list, copied from the existing client at release 124.2.2 (the filterGroups in each
// list screen). Expressions are the server's own search language and are sent unchanged. `usual` marks the filters
// the existing screen starts with. Every expression was accepted by the Gippsland demo server on 5 December 2026.
// Do not edit by hand to change meaning: a filter here must select the same records as the same filter there.
import type { FilterGroup } from './filters';

export const FILTERS: Readonly<Record<string, readonly FilterGroup[]>> = {
  AbstractInvoice: [
    { title: "Show", filters: [
      { name: "Payment plan", expression: "invoiceDate after yesterday and type == 1" },
      { name: "Credit notes", expression: "amountOwing != null and amountOwing < 0 and type == 1" },
      { name: "Unpaid invoices", expression: "amountOwing != null and amountOwing > 0 and type == 1", usual: true },
      { name: "Overdue", expression: "overdue > 0 and amountOwing > 0 and dateDue < today and type == 1" },
      { name: "Balanced (paid)", expression: "amountOwing == 0 and type == 1" },
      { name: "Quote", expression: "type == 2" },
    ] },
  ],
  Account: [
    { title: "Show", filters: [
      { name: "Enabled", expression: "isEnabled is true" },
      { name: "Not enabled", expression: "isEnabled not is true" },
    ] },
  ],
  AccountTransaction: [
    { title: "Show", filters: [
      { name: "Invoices", expression: "tableName == 'I'", usual: true },
      { name: "Payments", expression: "tableName == 'P' or tableName == 'O'", usual: true },
      { name: "Other", expression: "tableName != 'O' and tableName != 'P' and tableName != 'I'" },
    ] },
  ],
  Application: [
    { title: "Show", filters: [
      { name: "New", expression: "(status == NEW) and ((enrolBy >= today) or (enrolBy == null))", usual: true },
      { name: "In progress", expression: "(status == IN_PROGRESS) and ((enrolBy >= today) or (enrolBy == null))", usual: true },
      { name: "Offered", expression: "(status == OFFERED) and ((enrolBy >= today) or (enrolBy == null))", usual: true },
      { name: "Accepted", expression: "(status == ACCEPTED)", usual: true },
      { name: "Rejected", expression: "(status == REJECTED)", usual: true },
      { name: "Withdrawn", expression: "(status == WITHDRAWN)", usual: true },
      { name: "Expired", expression: "((status == NEW) or (status == IN_PROGRESS) or (status == OFFERED)) and (enrolBy before now)" },
    ] },
  ],
  ArticleProduct: [
    { title: "Show", filters: [
      { name: "Active", expression: "isOnSale == true", usual: true },
      { name: "Inactive", expression: "isOnSale == false" },
    ] },
  ],
  Assessment: [
    { title: "Show", filters: [
      { name: "Active", expression: "active == true", usual: true },
      { name: "Not active", expression: "active == false" },
    ] },
  ],
  AssessmentSubmission: [
    { title: "Show", filters: [
      { name: "Marked", expression: "markedOn not is null" },
    ] },
  ],
  Banking: [
    { title: "Show", filters: [
      { name: "Manual", expression: "type is MANUAL" },
      { name: "Auto", expression: "type not is MANUAL" },
    ] },
  ],
  Certificate: [
    { title: "Show", filters: [
      { name: "Draft", expression: "printedOn is null and revokedOn is null" },
      { name: "Printed", expression: "printedOn not is null and revokedOn is null" },
      { name: "Revoked", expression: "revokedOn not is null" },
    ] },
  ],
  Contact: [
    { title: "Show", filters: [
      { name: "Companies", expression: "isCompany == true" },
      { name: "Students", expression: "isStudent == true" },
      { name: "Students currently enrolled", expression: "(studentCourseClass.endDateTime >= yesterday or studentCourseClass.endDateTime == null) and studentCourseClass.isCancelled == false and studentEnrolments.status == SUCCESS" },
      { name: "Tutors", expression: "isTutor == true" },
      { name: "Tutors currently teaching", expression: "tutorCourseClass.endDateTime != null and tutorCourseClass.endDateTime >= yesterday and tutorCourseClass.isCancelled != true" },
    ] },
  ],
  CorporatePass: [
    { title: "Show", filters: [
      { name: "Current", expression: "expiryDate is null or expiryDate >= today", usual: true },
      { name: "Expired", expression: "expiryDate < today" },
    ] },
  ],
  Course: [
    { title: "Type", filters: [
      { name: "Courses", expression: "isTraineeship == false" },
      { name: "Traineeships", expression: "isTraineeship == true" },
    ] },
    { title: "Show", filters: [
      { name: "Enabled", expression: "(currentlyOffered == true) and (isShownOnWeb == false)", usual: true },
      { name: "Enabled and visible online", expression: "(currentlyOffered == true) and (isShownOnWeb == true)", usual: true },
      { name: "Disabled", expression: "(currentlyOffered == false) and (isShownOnWeb == false)" },
    ] },
  ],
  CourseClass: [
    { title: "Type", filters: [
      { name: "Classes", expression: "course.isTraineeship == false" },
      { name: "Traineeships", expression: "course.isTraineeship == true" },
    ] },
    { title: "Show", filters: [
      { name: "Current classes", expression: "startDateTime < tomorrow and endDateTime >= today and isCancelled is false", usual: true },
      { name: "Future classes", expression: "startDateTime >= tomorrow and endDateTime >= tomorrow and isCancelled is false", usual: true },
      { name: "Self-paced classes", expression: "type is DISTANT_LEARNING and isCancelled is false and (endDateTime is null or endDateTime >= today)", usual: true },
      { name: "Hybrid classes", expression: "type is HYBRID and isCancelled is false", usual: true },
      { name: "Unscheduled classes", expression: "(startDateTime is null or endDateTime is null) and type is WITH_SESSIONS and isCancelled is false" },
      { name: "Finished classes", expression: "isCancelled is false and endDateTime before today" },
      { name: "Cancelled classes", expression: "isCancelled is true" },
    ] },
  ],
  Discount: [
    { title: "Show", filters: [
      { name: "Active", expression: "((validTo >= today) or (validTo == null)) and ((validFrom <= today) or (validFrom == null))" },
      { name: "Inactive", expression: "((validTo <= today) or (validFrom >= today))" },
    ] },
  ],
  Document: [
    { title: "Show", filters: [
      { name: "Website", expression: "webVisibility is PUBLIC and isRemoved is false", usual: true },
      { name: "Private", expression: "webVisibility is PRIVATE and isRemoved is false", usual: true },
      { name: "Tutors and enrolled students", expression: "webVisibility is STUDENTS and isRemoved is false", usual: true },
      { name: "Tutors", expression: "webVisibility is TUTORS and isRemoved is false", usual: true },
      { name: "Linkable", expression: "(webVisibility is PUBLIC or webVisibility is LINK) and isRemoved is false", usual: true },
      { name: "Bin", expression: "isRemoved is true" },
    ] },
  ],
  Enrolment: [
    { title: "Show", filters: [
      { name: "Current active", expression: "(((status == QUEUED) or (status == IN_TRANSACTION)) and ((courseClass.endDateTime == null) or (courseClass.endDateTime >= today))) or((status == SUCCESS) and (isClassCompleted is false))", usual: true },
      { name: "Completed active", expression: "isClassCompleted is true" },
      { name: "Cancelled", expression: "status in (CANCELLED, REFUNDED)" },
      { name: "Failed", expression: "status in (FAILED, FAILED_NO_PLACES, FAILED_CARD_DECLINED, CORRUPTED)" },
    ] },
  ],
  Faculty: [
    { title: "Show", filters: [
      { name: "Visible online", expression: "isShownOnWeb == true", usual: true },
    ] },
  ],
  Lead: [
    { title: "Status", filters: [
      { name: "Open", expression: "(status == OPEN)", usual: true },
      { name: "Closed", expression: "(status == CLOSED)" },
    ] },
  ],
  MembershipProduct: [
    { title: "Show", filters: [
      { name: "Active", expression: "isOnSale == true", usual: true },
      { name: "Inactive", expression: "isOnSale == false" },
    ] },
  ],
  Message: [
    { title: "Show", filters: [
      { name: "Email", expression: "smsText is null" },
      { name: "SMS", expression: "smsText not is null" },
    ] },
  ],
  Module: [
    { title: "Show", filters: [
      { name: "Offered", expression: "isOffered == true", usual: true },
      { name: "Not offered", expression: "isOffered == false" },
    ] },
  ],
  Outcome: [
    { title: "Show", filters: [
      { name: "In progress", expression: "status == STATUS_NOT_SET", usual: true },
      { name: "Pass", expression: "(status == STATUS_ASSESSABLE_PASS) or (status == STATUS_NON_ASSESSABLE_COMPLETED)" },
      { name: "Fail", expression: "(status == STATUS_ASSESSABLE_FAIL) or (status == STATUS_NON_ASSESSABLE_NOT_COMPLETED)" },
      { name: "Withdrawn", expression: "(status == STATUS_ASSESSABLE_WITHDRAWN)" },
      { name: "Other", expression: "(status != STATUS_NOT_SET) and (status != STATUS_ASSESSABLE_PASS) and (status != STATUS_NON_ASSESSABLE_COMPLETED) and (status != STATUS_ASSESSABLE_FAIL) and (status != STATUS_NON_ASSESSABLE_NOT_COMPLETED) and (status != STATUS_ASSESSABLE_WITHDRAWN)" },
    ] },
  ],
  PaymentIn: [
    { title: "Show", filters: [
      { name: "Unbanked", expression: "bankingId == null and (status !== FAILED and status !== FAILED_CARD_DECLINED and status !== FAILED_NO_PLACES and status !== CORRUPTED) and (paymentMethod.type !== CONTRA and paymentMethod.type !== INTERNAL and paymentMethod.type !== REVERSE and paymentMethod.type !== VOUCHER)", usual: true },
      { name: "Banked", expression: "bankingId !== null and (status !== FAILED and status !== FAILED_CARD_DECLINED and status !== FAILED_NO_PLACES and status !== CORRUPTED) and (paymentMethod.type !== CONTRA and paymentMethod.type !== INTERNAL and paymentMethod.type !== REVERSE and paymentMethod.type !== VOUCHER) and reversedById == null" },
      { name: "Failed", expression: "(status == FAILED or status == FAILED_CARD_DECLINED or status == FAILED_NO_PLACES or status == CORRUPTED) and (paymentMethod.type !== CONTRA and paymentMethod.type !== INTERNAL and paymentMethod.type !== REVERSE and paymentMethod.type !== VOUCHER)" },
      { name: "System", expression: "(paymentMethod.type == CONTRA or paymentMethod.type == INTERNAL or paymentMethod.type == REVERSE or paymentMethod.type == VOUCHER)" },
      { name: "Reversed", expression: "status == SUCCESS and (paymentMethod.type !== INTERNAL and paymentMethod.type !== REVERSE and paymentMethod.type !== VOUCHER) and reversalOfId !== null" },
    ] },
  ],
  PaymentOut: [
    { title: "Show", filters: [
      { name: "Success", expression: "status is SUCCESS" },
      { name: "Other", expression: "status not is SUCCESS" },
    ] },
  ],
  Payslip: [
    { title: "Status", filters: [
      { name: "New", expression: "status is HOLLOW" },
      { name: "Completed", expression: "status is COMPLETED" },
      { name: "Approved", expression: "status is APPROVED" },
      { name: "Paid/Exported", expression: "status is FINALISED" },
    ] },
  ],
  PriorLearning: [
    { title: "Show", filters: [
      { name: "VET", expression: "outcomes.vet is true" },
      { name: "non-VET", expression: "outcomes.vet is false" },
    ] },
  ],
  ProductItem: [
    { title: "Show", filters: [
      { name: "Product", expression: "(type is ARTICLE)", usual: true },
      { name: "Membership", expression: "(type is MEMBERSHIP)", usual: true },
      { name: "Voucher", expression: "(type is VOUCHER)", usual: true },
    ] },
    { title: "Status", filters: [
      { name: "Active", expression: "(status == ACTIVE and ((type is ARTICLE or type is VOUCHER) or expiryDate after today))", usual: true },
      { name: "Cancelled", expression: "(status in (CREDITED, CANCELLED))" },
      { name: "Expired", expression: "(status == EXPIRED or (expiryDate before today and status == ACTIVE or status == NEW and type is MEMBERSHIP))" },
      { name: "Delivered (Products)", expression: "(status == DELIVERED)" },
      { name: "Redeemed (Vouchers)", expression: "(status == REDEEMED)" },
    ] },
  ],
  Qualification: [
    { title: "Status", filters: [
      { name: "Offered", expression: "isOffered == true", usual: true },
      { name: "Not offered", expression: "isOffered == false" },
    ] },
    { title: "Type", filters: [
      { name: "Qualification", expression: "type == QUALIFICATION_TYPE" },
      { name: "Accredited courses", expression: "type == COURSE_TYPE" },
      { name: "Skill sets", expression: "type == SKILLSET_TYPE" },
      { name: "Local skill sets", expression: "type == SKILLSET_LOCAL_TYPE" },
      { name: "Higher education", expression: "type == HIGHER_TYPE" },
    ] },
  ],
  Room: [
    { title: "Show", filters: [
      { name: "Virtual", expression: "site.isVirtual is true" },
      { name: "Real", expression: "site.isVirtual not is true" },
    ] },
  ],
  Site: [
    { title: "Show", filters: [
      { name: "Administration Center", expression: "isAdministrationCentre == true" },
      { name: "Shown on Web", expression: "isShownOnWeb == true" },
      { name: "Virtual", expression: "isVirtual == true" },
    ] },
  ],
  Survey: [
    { title: "Show", filters: [
      { name: "Waiting review", expression: "visibility == REVIEW" },
      { name: "Public testimonial", expression: "visibility == TESTIMONIAL" },
      { name: "Not testimonial", expression: "visibility == NOT_TESTIMONIAL" },
      { name: "Hidden by student", expression: "visibility == STUDENT_HIDDEN" },
    ] },
  ],
  VoucherProduct: [
    { title: "Show", filters: [
      { name: "Active", expression: "isOnSale == true", usual: true },
      { name: "Inactive", expression: "isOnSale == false" },
    ] },
  ],
};
