#!/usr/bin/env node

/**
 * DBMLファイルからPostgreSQL用のSQL DDLを生成するスクリプト
 *
 * 使用方法:
 * node database/generate-sql.js
 *
 * 必要なパッケージ:
 * npm install @dbml/cli
 *
 * 注意: このスクリプトは人狼ゲームアプリケーション用のスキーマを生成します。
 * レーティングシステムを含む完全なデータベース構造が生成されます。
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 設定
const DBML_FILE = path.join(__dirname, 'schema.dbml');
const OUTPUT_DIR = path.join(__dirname, 'migrations');
const SQL_FILE = path.join(OUTPUT_DIR, '001_initial_schema.sql');

// 出力ディレクトリの作成
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  console.log(`✅ ディレクトリを作成しました: ${OUTPUT_DIR}`);
}

try {
  // DBMLからSQLを生成
  console.log('🔄 DBMLファイルからSQLを生成中...');

  const command = `npx @dbml/cli dbml2sql ${DBML_FILE} --postgres`;
  const sqlOutput = execSync(command, { encoding: 'utf8' });

  // SQLファイルに書き込み
  fs.writeFileSync(SQL_FILE, sqlOutput);
  console.log(`✅ SQLファイルを生成しました: ${SQL_FILE}`);

  // 生成されたSQLの行数を表示
  const lineCount = sqlOutput.split('\n').length;
  console.log(`📊 生成されたSQLの行数: ${lineCount}行`);

  console.log('\n🎉 SQL DDLの生成が完了しました！');
  console.log(`📁 ファイル: ${SQL_FILE}`);
  console.log('\n📊 生成されたスキーマには以下が含まれます:');
  console.log(
    '   - ユーザー管理（レーティングシステム含む、ソフトデリート対応）'
  );
  console.log('   - チャンネル・ゲーム管理');
  console.log('   - メッセージシステム');
  console.log('   - 役職別戦績管理');
  console.log('\n次のコマンドでPostgreSQLに適用できます:');
  console.log(`psql -d your_database_name -f ${SQL_FILE}`);
} catch (error) {
  console.error('❌ エラーが発生しました:');
  console.error(error.message);

  if (
    error.message.includes('command not found') ||
    error.message.includes('npx')
  ) {
    console.log('\n💡 解決方法:');
    console.log('npm install -g @dbml/cli');
    console.log('または');
    console.log('npm install @dbml/cli');
  }

  process.exit(1);
}
