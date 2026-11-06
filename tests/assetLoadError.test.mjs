import test from 'node:test';
import assert from 'node:assert/strict';
import {isAssetLoadError} from '../src/lib/assetLoadError.ts';
test('only recognized bundle-load failures receive update recovery guidance',()=>{
 for(const message of ['Unable to preload CSS for /assets/CityLaunchPaths-old.css','Failed to fetch dynamically imported module: https://example.test/assets/module.js','Importing a module script failed.','error loading dynamically imported module','Loading chunk 39 failed.'])assert.equal(isAssetLoadError(new Error(message)),true,message);
 for(const error of [null,{},'Failed to fetch dynamically imported module',new Error('Failed to fetch customer record'),new Error('Private application error'),new Error('Chunk data was missing')])assert.equal(isAssetLoadError(error),false);
});
