import Database from 'better-sqlite3';

const db = new Database('rosae.db');

try {
  console.log('Checking if new tables exist...\n');

  // Check infrastructure_issues table
  try {
    const infraIssues = db.prepare('PRAGMA table_info(infrastructure_issues)').all();
    console.log('✅ infrastructure_issues table exists:');
    console.log(infraIssues);
  } catch (error) {
    console.log('❌ infrastructure_issues table does not exist');
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Check tasks table
  try {
    const tasks = db.prepare('PRAGMA table_info(tasks)').all();
    console.log('✅ tasks table exists:');
    console.log(tasks);
  } catch (error) {
    console.log('❌ tasks table does not exist');
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Check infrastructure_issue_comments table
  try {
    const comments = db.prepare('PRAGMA table_info(infrastructure_issue_comments)').all();
    console.log('✅ infrastructure_issue_comments table exists:');
    console.log(comments);
  } catch (error) {
    console.log('❌ infrastructure_issue_comments table does not exist');
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Check if users table has data
  try {
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
    console.log(`Users in database: ${userCount.count}`);

    if (userCount.count > 0) {
      const users = db.prepare('SELECT id, email, firstName, lastName, role FROM users').all();
      console.log('Users:');
      users.forEach(user => {
        console.log(`- ${user.firstName} ${user.lastName} (${user.email}) - Role: ${user.role}`);
      });
    }
  } catch (error) {
    console.log('❌ Error checking users table:', error.message);
  }

} catch (error) {
  console.error('Error:', error.message);
} finally {
  db.close();
}