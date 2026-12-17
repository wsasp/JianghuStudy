package com.jianghuxiuxitai.study;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.AtomicFile;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

@CapacitorPlugin(name = "StudyFiles")
public class StudyFilesPlugin extends Plugin {
    private AtomicFile store() {
        return new AtomicFile(new File(getContext().getNoBackupFilesDir(), "study-snapshot.json"));
    }

    @PluginMethod
    public synchronized void load(PluginCall call) {
        try {
            call.resolve(new JSObject().put("contents", new String(store().readFully(), StandardCharsets.UTF_8)));
        } catch (FileNotFoundException error) {
            if (store().getBaseFile().exists()) call.reject("Cannot read local study data", error);
            else call.resolve(new JSObject().put("contents", ""));
        } catch (IOException error) {
            call.reject("Cannot read local study data", error);
        }
    }

    @PluginMethod
    public synchronized void save(PluginCall call) {
        String contents = call.getString("contents");
        if (contents == null) {
            call.reject("Missing study snapshot");
            return;
        }
        AtomicFile file = store();
        FileOutputStream output = null;
        try {
            byte[] bytes = contents.getBytes(StandardCharsets.UTF_8);
            output = file.startWrite();
            output.write(bytes);
            output.getFD().sync();
            file.finishWrite(output);
            output = null;
            if (!Arrays.equals(bytes, file.readFully())) throw new IOException("Commit verification failed");
            call.resolve();
        } catch (IOException error) {
            if (output != null) file.failWrite(output);
            call.reject("Cannot save local study data", error);
        }
    }

    @PluginMethod
    public void exportBackup(PluginCall call) {
        if (call.getString("contents") == null) {
            call.reject("Missing backup contents");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, call.getString("name", "study-backup.json"));
        startActivityForResult(call, intent, "writeBackup");
    }

    @ActivityCallback
    private void writeBackup(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        Uri uri = result.getData().getData();
        if (uri == null) {
            call.reject("No backup destination");
            return;
        }
        try (OutputStream output = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (output == null) throw new IOException("Backup destination unavailable");
            output.write(call.getString("contents").getBytes(StandardCharsets.UTF_8));
        } catch (IOException | SecurityException error) {
            call.reject("Cannot export backup", error);
            return;
        }
        call.resolve(new JSObject().put("saved", true));
    }
}
