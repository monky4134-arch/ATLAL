package com.ahmed.muallaqat;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/**
 * أطلال v3.1 — serves the generated verse-card PNG from the app cache
 * dir so it can be shared with other apps (WhatsApp, Photos, ...)
 * without any permission and without androidx FileProvider (this is a
 * manual no-Gradle build). Declared in the manifest with
 * exported=false + grantUriPermissions=true; the share intent grants
 * the receiving app temporary read access to the one card URI.
 *
 * URI shape: content://com.ahmed.muallaqat.files/atlal-<poem>-<n>.png
 * Only plain file names inside cacheDir/cards are served.
 */
public class CardFileProvider extends ContentProvider {

    static File cardsDir(android.content.Context ctx) {
        File dir = new File(ctx.getCacheDir(), "cards");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private File fileFor(Uri uri) {
        String name = uri.getLastPathSegment();
        if (name == null || !name.matches("[A-Za-z0-9._-]+")) return null;
        return new File(cardsDir(getContext()), name);
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public String getType(Uri uri) {
        return "image/png";
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection,
                        String[] selectionArgs, String sortOrder) {
        File f = fileFor(uri);
        MatrixCursor cursor = new MatrixCursor(
                new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        if (f != null && f.exists()) {
            cursor.addRow(new Object[]{f.getName(), f.length()});
        }
        return cursor;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode)
            throws FileNotFoundException {
        File f = fileFor(uri);
        if (f == null || !f.exists()) throw new FileNotFoundException(uri.toString());
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection,
                      String[] selectionArgs) {
        throw new UnsupportedOperationException();
    }
}
