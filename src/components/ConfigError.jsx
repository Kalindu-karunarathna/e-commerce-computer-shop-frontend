export default function ConfigError({ missingVariables = [] }) {
  return (
    <div className="min-h-screen w-full bg-primary flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-lg p-8 text-center space-y-4">
        <img src="/logo.png" alt="Computech" className="mx-auto h-14 w-auto" />
        <h1 className="text-2xl font-bold text-gray-900">
          Application Configuration Error
        </h1>
        <p className="text-sm text-gray-600">
          Computech cannot start because required environment configuration is
          missing. Please configure your <code>.env</code> file and restart the
          application.
        </p>
        {missingVariables.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-left text-sm text-red-800">
            <p className="font-semibold mb-1">Missing required variables:</p>
            <ul className="list-disc list-inside space-y-1 font-mono">
              {missingVariables.map((variable) => (
                <li key={variable}>{variable}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-gray-500">
          See <code>.env.example</code> in the project root for the expected
          variables.
        </p>
      </div>
    </div>
  );
}
