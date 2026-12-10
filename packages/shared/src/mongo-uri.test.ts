import { describe, expect, it } from 'vitest';
import { buildMongoUri, mongoParamsReady, resolveMongoUri, validMongoUri } from './mongo-uri.js';

describe('buildMongoUri', () => {
  it('builds mongodb+srv with query options', () => {
    const uri = buildMongoUri({
      protocol: 'mongodb+srv',
      hostname: 'cluster.example.net',
      port: '27017',
      username: 'user',
      password: 'secret',
      authSource: 'admin',
      retryWrites: true,
    });
    expect(uri).toBe(
      'mongodb+srv://user:secret@cluster.example.net/?authSource=admin&retryWrites=true',
    );
  });

  it('builds mongodb with port', () => {
    const uri = buildMongoUri({
      protocol: 'mongodb',
      hostname: 'localhost',
      port: '27018',
      username: 'admin',
      password: 'p@ss',
      authSource: 'admin',
      retryWrites: false,
    });
    expect(uri).toBe('mongodb://admin:p%40ss@localhost:27018/?authSource=admin');
  });
});

describe('resolveMongoUri', () => {
  it('prefers trimmed uri in uri mode', () => {
    expect(resolveMongoUri('uri', ' mongodb://h ', { hostname: 'x' } as never)).toBe('mongodb://h');
  });

  it('builds from params in params mode', () => {
    const uri = resolveMongoUri('params', '', {
      protocol: 'mongodb+srv',
      hostname: 'h.example',
      port: '',
      username: 'u',
      password: 'p',
      authSource: '',
      retryWrites: false,
    });
    expect(uri).toBe('mongodb+srv://u:p@h.example/');
  });
});

describe('validMongoUri', () => {
  it('accepts mongodb and srv', () => {
    expect(validMongoUri('mongodb://localhost:27017')).toBe(true);
    expect(validMongoUri('mongodb+srv://cluster.example.net')).toBe(true);
    expect(validMongoUri('http://bad')).toBe(false);
  });
});

describe('mongoParamsReady', () => {
  it('requires host, user and password', () => {
    expect(
      mongoParamsReady({
        protocol: 'mongodb+srv',
        hostname: 'h',
        port: '',
        username: 'u',
        password: 'p',
        authSource: 'admin',
        retryWrites: true,
      }),
    ).toBe(true);
    expect(
      mongoParamsReady({
        protocol: 'mongodb+srv',
        hostname: '',
        port: '',
        username: 'u',
        password: 'p',
        authSource: 'admin',
        retryWrites: true,
      }),
    ).toBe(false);
  });
});