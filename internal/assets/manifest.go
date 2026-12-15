// Package assets pins the exact bytes that MoriCam uses at runtime.
package assets

import (
	"crypto/sha256"
	"fmt"
	"io/fs"
)

type File struct {
	Path, Member, SHA256 string
}

type Dependency struct {
	URL, SHA256 string
	Files       []File
}

// Member is the literal path inside the upstream npm archive.
// A single file with no Member comes directly from the URL.
var Dependencies = []Dependency{
	{
		URL:    "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/1/selfie_segmenter_landscape.tflite",
		SHA256: "490e9ea734313e0de10fa0cd9e3c6133e36ea4db2b7a49bde9ef019f72796b8e",
		Files:  []File{{"selfie.tflite", "", "490e9ea734313e0de10fa0cd9e3c6133e36ea4db2b7a49bde9ef019f72796b8e"}},
	},
	{
		URL:    "https://registry.npmjs.org/three/-/three-0.174.0.tgz",
		SHA256: "d8fb8a21fbad612ef248dae2c87d817d468fd57f062e5cf9f90570ae7a5778a6",
		Files: []File{
			{"three.core.min.js", "package/build/three.core.min.js", "5b48b9aeb135d530189b434a983ddf1d9483f67cf52f26adda8622a7bdd30708"},
			{"three.module.min.js", "package/build/three.module.min.js", "55a51b908c29dfe6b9589d4556dba6fb870a14a118646f155b96b0d33e3e2bea"},
		},
	},
	{
		URL:    "https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.22-rc.20250304.tgz",
		SHA256: "22394f64b4ad92d1e97a586ea08002d73735a390b726af40beac9bb3b0cc6563",
		Files: []File{
			{"vision_bundle.mjs", "package/vision_bundle.mjs", "3252b10e0fd26c4095e4b6ee545c1c898120b3a3813388ecd4876abe6f1399a9"},
			{"wasm/vision_wasm_internal.js", "package/wasm/vision_wasm_internal.js", "4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb"},
			{"wasm/vision_wasm_internal.wasm", "package/wasm/vision_wasm_internal.wasm", "f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7"},
			{"wasm/vision_wasm_nosimd_internal.js", "package/wasm/vision_wasm_nosimd_internal.js", "927def7b465c51b86e4b3060f93646aca4e27121f4b8fc0483786e407ea9cf1f"},
			{"wasm/vision_wasm_nosimd_internal.wasm", "package/wasm/vision_wasm_nosimd_internal.wasm", "3821ea9b1f7fb8c549ef2a064ef5c85750bf375c545a49fd6eea0df44a95f1f4"},
		},
	},
	{
		URL:    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
		SHA256: "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
		Files:  []File{{"face.task", "", "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"}},
	},
}

func Check(data []byte, want string) error {
	if fmt.Sprintf("%x", sha256.Sum256(data)) != want {
		return fmt.Errorf("SHA-256 mismatch, expected %s", want)
	}
	return nil
}

func (d Dependency) Verify(root fs.FS) error {
	for _, f := range d.Files {
		b, err := fs.ReadFile(root, f.Path)
		if err != nil {
			return err
		}
		if err = Check(b, f.SHA256); err != nil {
			return fmt.Errorf("%s: %w", f.Path, err)
		}
	}
	return nil
}
