// Canvas API scopes requested in the OAuth flow. This list must be identical to the
// scopes enabled on the API developer key (UofA: canvas-integration/lti/api-developer-key.md
// in the study's documentation repository). With enforced scopes, Canvas rejects an
// authorization request that asks for a scope the key does not have, and answers 401
// to any call whose scope was not granted.
export const REQUIRED_CANVAS_SCOPES = [
  // Instructor and course context
  'url:GET|/api/v1/users/:id',
  'url:GET|/api/v1/users/:user_id/courses',
  'url:GET|/api/v1/courses/:course_id/users',
  'url:GET|/api/v1/courses/:course_id/enrollments',
  // Assignments and quizzes
  'url:GET|/api/v1/courses/:course_id/assignments',
  'url:GET|/api/v1/courses/:course_id/assignments/:id',
  'url:GET|/api/v1/courses/:course_id/quizzes',
  'url:GET|/api/v1/courses/:course_id/quizzes/:quiz_id/questions',
  'url:GET|/api/v1/courses/:course_id/quizzes/:quiz_id/submissions',
  'url:GET|/api/v1/quiz_submissions/:quiz_submission_id/questions',
  'url:GET|/api/v1/courses/:course_id/quizzes/:quiz_id/reports',
  // Submissions and attached files
  'url:GET|/api/v1/courses/:course_id/assignments/:assignment_id/submissions',
  'url:GET|/api/v1/courses/:course_id/assignments/:assignment_id/submissions/:user_id',
  'url:GET|/api/v1/courses/:course_id/students/submissions',
  'url:GET|/api/v1/files/:id',
  'url:GET|/files/:file_id/download',
  // Writes: post approved feedback, optional Inbox notice
  'url:PUT|/api/v1/courses/:course_id/assignments/:assignment_id/submissions/:user_id',
  'url:POST|/api/v1/conversations'
];
