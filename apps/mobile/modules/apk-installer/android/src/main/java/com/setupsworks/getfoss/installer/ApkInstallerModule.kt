package com.setupsworks.getfoss.installer

import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Environment
import android.provider.Settings
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.FileInputStream
import java.security.MessageDigest

private const val APK = "application/vnd.android.package-archive"

/**
 * Downloads APKs with Android's DownloadManager and hands them to the system installer.
 * Android itself always asks the person before anything is installed or removed.
 */
class ApkInstallerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val downloads: DownloadManager
    get() = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager

  override fun definition() = ModuleDefinition {
    Name("ApkInstaller")

    Function("canInstall") { context.packageManager.canRequestPackageInstalls() }

    Function("allowInstalls") {
      start(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")))
    }

    // ids go to JavaScript as strings so that no digits are lost
    Function("download") { url: String, fileName: String, title: String ->
      val uri = Uri.parse(url)
      if (uri.scheme != "https" || uri.host != "github.com") {
        throw CodedException("Only GitHub release files can be downloaded")
      }
      val safe = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_")
      val request = DownloadManager.Request(uri)
        .setTitle(title)
        .setMimeType(APK)
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
        .setDestinationInExternalFilesDir(context, Environment.DIRECTORY_DOWNLOADS, safe)
      downloads.enqueue(request).toString()
    }

    Function("status") { id: String -> status(id.toLong()) }

    // to compare with GitHub's fingerprint before installing; async because APKs are large
    AsyncFunction("sha256") { id: String ->
      val digest = MessageDigest.getInstance("SHA-256")
      downloads.openDownloadedFile(id.toLong()).use { file ->
        FileInputStream(file.fileDescriptor).use { input ->
          val buffer = ByteArray(1 shl 16)
          while (true) {
            val n = input.read(buffer)
            if (n < 0) break
            digest.update(buffer, 0, n)
          }
        }
      }
      digest.digest().joinToString("") { "%02x".format(it) }
    }

    // also deletes the file
    Function("remove") { id: String -> downloads.remove(id.toLong()) }

    Function("install") { id: String ->
      val uri = downloads.getUriForDownloadedFile(id.toLong())
        ?: throw CodedException("The downloaded file is gone")
      start(Intent(Intent.ACTION_VIEW).setDataAndType(uri, APK).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
    }

    Function("installed") { packageName: String ->
      try {
        describe(context.packageManager.getPackageInfo(packageName, 0))
      } catch (e: PackageManager.NameNotFoundException) {
        null
      }
    }

    Function("uninstall") { packageName: String ->
      start(Intent(Intent.ACTION_DELETE, Uri.parse("package:$packageName")))
    }

    Function("open") { packageName: String ->
      val intent = context.packageManager.getLaunchIntentForPackage(packageName)
      if (intent != null) start(intent)
      intent != null
    }
  }

  private fun start(intent: Intent) {
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  private fun describe(info: PackageInfo): Map<String, Any?> = mapOf(
    "packageName" to info.packageName,
    "versionName" to info.versionName,
    "versionCode" to info.longVersionCode.toString()
  )

  private fun status(id: Long): Map<String, Any?> {
    downloads.query(DownloadManager.Query().setFilterById(id)).use { row ->
      if (!row.moveToFirst()) return mapOf("state" to "missing")
      fun number(column: String) = row.getLong(row.getColumnIndexOrThrow(column))
      val state = when (number(DownloadManager.COLUMN_STATUS).toInt()) {
        DownloadManager.STATUS_SUCCESSFUL -> "done"
        DownloadManager.STATUS_FAILED -> "failed"
        else -> "running"
      }
      val result = mutableMapOf<String, Any?>(
        "state" to state,
        "bytes" to number(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR).toDouble(),
        "total" to number(DownloadManager.COLUMN_TOTAL_SIZE_BYTES).toDouble()
      )
      if (state == "done") {
        val path = row.getString(row.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI))?.let { Uri.parse(it).path }
        val archive = path?.let { context.packageManager.getPackageArchiveInfo(it, 0) }
        // a file Android cannot read as an app is a failed download
        if (archive == null) result["state"] = "failed" else result.putAll(describe(archive))
      }
      return result
    }
  }
}
