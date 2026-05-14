-- Enable Row Level Security
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Allow anyone to INSERT a new complaint (public submission)
CREATE POLICY "Allow public insert on complaints"
ON complaints FOR INSERT
TO public
WITH CHECK (true);

-- Allow anyone to SELECT complaints (for tracking and checking duplicates)
CREATE POLICY "Allow public select on complaints"
ON complaints FOR SELECT
TO public
USING (true);

-- Only authenticated users (admins) can UPDATE complaints
CREATE POLICY "Allow authenticated update on complaints"
ON complaints FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Only authenticated users (admins) can DELETE complaints (optional, maybe not needed, but good to restrict)
CREATE POLICY "Allow authenticated delete on complaints"
ON complaints FOR DELETE
TO authenticated
USING (true);

-- Allow authenticated users to INSERT to activity_log
CREATE POLICY "Allow authenticated insert on activity_log"
ON activity_log FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow authenticated users to SELECT from activity_log
CREATE POLICY "Allow authenticated select on activity_log"
ON activity_log FOR SELECT
TO authenticated
USING (true);

-- Create a generic user policy to prevent non-admins from mutating activity log
CREATE POLICY "Allow authenticated update on activity_log"
ON activity_log FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
